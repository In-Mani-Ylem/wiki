// Renders Ultima Online item art in any hue from the shard's client files.
// Run `npm run uo -- help` for the commands.

import fs from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { Client, DEFAULT_CLIENT_DIR, hex, parseNumber, TileFlag } from './client.ts'
import { craftManifest, indexScripts } from './craftlist.ts'
import { exportCrafting } from './crafting.ts'
import { exportManifest, hueSets, huesFingerprint, type Manifest, REPO, slug } from './export.ts'
import { decodePng } from './png.ts'
import { to8, toRgba } from './render.ts'

const HELP = `Usage: npm run uo -- <command> [options]

  find <text>               Items whose tiledata name contains the text
  render <id...>            Draw item IDs (0x13B2 or 5042) in the hues given
  export <manifest.json>    Draw every item in a manifest (see scripts/uo/sets/)
  crafting                  Export the art and colours the wiki's crafting tables need
                            (reads content/data/crafting/*.json)
  craftlist <DefX.cs>       Make a manifest from a RunUO craft definition, as a pre-AoS shard runs it
  palette                   Write a page of all 3000 hues to look through
  hue <n...>                Print a hue's name and colours
  check                     Compare against the wood viewer's art and hues

Options:
  --hues <spec>     Named sets (${Object.keys(hueSets()).join(', ')}), numbers and ranges: "woods" or "0,1161,1100-1110"
  --out <dir>       Where files go (default: exports/uo/<name>)
  --lit             Brighten as the client draws at full light (×1.27), as the wood viewer shows
  --scale <n>       Save images n times their size, pixel for pixel, e.g. 2 for wiki pages
  --only <text>     export: only items whose name contains the text
  --title <text>    render/craftlist: the set's title
  --scripts <dir>   craftlist: RunUO's Scripts folder, to take art IDs and add-on tiles from the item classes
  --client <dir>    The shard's client folder (default: UO_CLIENT_DIR or ${DEFAULT_CLIENT_DIR})
`

const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    hues: { type: 'string' },
    out: { type: 'string' },
    lit: { type: 'boolean' },
    scale: { type: 'string' },
    only: { type: 'string' },
    title: { type: 'string' },
    client: { type: 'string' },
    scripts: { type: 'string' },
    help: { type: 'boolean', short: 'h' },
  },
})
const [command, ...args] = positionals
const LIT = 1.27
const defaultOut = (name: string) => path.join(REPO, 'exports/uo', slug(name))

function report(r: { dir: string, count: number, skipped: string[], errors: string[] }) {
  console.log(`Wrote ${r.count} images to ${r.dir}`)
  console.log(`Open ${path.join(r.dir, 'index.html')} to look them over.`)
  if (r.skipped.length) console.log(`Skipped ${r.skipped.length} without art:\n  ${r.skipped.join('\n  ')}`)
  if (r.errors.length) console.log(`Failed ${r.errors.length}:\n  ${r.errors.join('\n  ')}`)
}

function main() {
  if (!command || command === 'help' || opt.help) return console.log(HELP)
  const client = new Client(opt.client)

  switch (command) {
    case 'find': {
      const q = args.join(' ').toLowerCase()
      if (!q) throw new Error('find needs some text, e.g. find bow')
      const hits = client.items.filter(it => it.name.toLowerCase().includes(q) && client.art(it.id))
      for (const it of hits.slice(0, 300)) {
        const flags = [it.flags & TileFlag.PartialHue && 'partial hue', it.flags & TileFlag.Wearable && `worn (anim ${it.anim})`].filter(Boolean).join(', ')
        console.log(`${hex(it.id).padEnd(7)} ${String(it.id).padStart(5)}  ${it.name}${flags ? `  [${flags}]` : ''}`)
      }
      console.log(`${hits.length} items${hits.length > 300 ? ' (first 300 shown)' : ''}`)
      return
    }

    case 'render': {
      if (!args.length) throw new Error('render needs at least one item ID, e.g. render 0x13B2 --hues 0,1161')
      const title = opt.title ?? args.join(' ')
      const manifest: Manifest = {
        title,
        items: args.map((a) => {
          const id = parseNumber(a)
          return { name: `${client.item(id)?.name || 'item'} ${hex(id)}`, art: id }
        }),
      }
      return report(exportManifest(client, manifest, { out: opt.out ?? defaultOut(title), hues: opt.hues ?? '0', lit: opt.lit ? LIT : 1, scale: Number(opt.scale ?? 1) }))
    }

    case 'export': {
      const file = args[0]
      if (!file) throw new Error('export needs a manifest, e.g. export scripts/uo/sets/tinkering.json')
      const manifest = JSON.parse(fs.readFileSync(file, 'utf8')) as Manifest
      return report(exportManifest(client, manifest, { out: opt.out ?? defaultOut(manifest.title), hues: opt.hues, lit: opt.lit ? LIT : 1, only: opt.only, scale: Number(opt.scale ?? 1) }))
    }

    case 'craftlist': {
      const file = args[0]
      if (!file) throw new Error('craftlist needs a RunUO craft definition, e.g. craftlist DefTinkering.cs')
      const title = opt.title ?? path.basename(file, '.cs').replace(/^Def/, '')
      const scripts = opt.scripts
        ? indexScripts(opt.scripts, d => (fs.readdirSync(d, { recursive: true }) as string[]).map(f => path.join(d, f)), f => fs.readFileSync(f, 'utf8'))
        : undefined
      const manifest = craftManifest(client, fs.readFileSync(file, 'utf8'), title, `Generated from RunUO ${path.basename(file)} (pre-AoS). Check against the shard's craft menu.`, scripts)
      if (opt.hues) manifest.hues = opt.hues
      const json = `${JSON.stringify(manifest, null, 2).replace(/\n\s+("skill": )\[\n\s+(\S+),\n\s+(\S+)\n\s+\]/g, '\n      $1[$2, $3]')}\n`
      if (opt.out) fs.writeFileSync(opt.out, json)
      else process.stdout.write(json)
      const todo = manifest.items.filter(i => i.todo)
      console.error(`${manifest.items.length} items, ${manifest.items.filter(i => i.art).length} with art, ${todo.length} to check${opt.out ? ` → ${opt.out}` : ''}`)
      return
    }

    case 'palette': {
      const out = opt.out ?? path.join(REPO, 'exports/uo')
      fs.mkdirSync(out, { recursive: true })
      const rgb = (c: number) => `rgb(${to8((c >> 10) & 31)},${to8((c >> 5) & 31)},${to8(c & 31)})`
      const rows = client.hues.map(h => `<li data-k="${h.number} ${h.name.toLowerCase()}"><b>${h.number}</b><i style="background:linear-gradient(90deg,${[...h.colors].map(rgb).join(',')})"></i><span>${h.name.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span></li>`)
      const file = path.join(out, 'hues.html')
      fs.writeFileSync(file, `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Hues</title><style>
body{margin:0;padding:1.5rem;background:#12100d;color:#ece4d6;font:13px system-ui,sans-serif}input{font:inherit;padding:4px 8px;margin-bottom:1rem;width:20rem}
ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(20rem,1fr));gap:2px 16px}
li{display:grid;grid-template-columns:3.2rem 9rem 1fr;gap:8px;align-items:center;cursor:pointer}li:hover{background:#221f1a}b{font:12px ui-monospace,monospace;text-align:right}i{height:14px;border-radius:2px}span{color:#a39886;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
</style></head><body><h1>All hues</h1><p>From ${client.dir} (Hues.mul ${huesFingerprint(client)}). Brightness 0 on the left, 31 on the right. Click a hue to copy its number.</p>
<input placeholder="Filter by number or name" oninput="const q=this.value.toLowerCase();for(const li of document.querySelectorAll('li'))li.hidden=!li.dataset.k.includes(q)">
<ul onclick="const li=event.target.closest('li');if(li)navigator.clipboard.writeText(li.dataset.k.split(' ')[0])">${rows.join('')}</ul></body></html>`)
      console.log(`Wrote ${file}`)
      return
    }

    case 'hue': {
      for (const a of args) {
        const h = client.hue(parseNumber(a))
        if (!h) continue
        console.log(`${h.number} ${hex(h.number)} "${h.name}"`)
        console.log(`  ${[...h.colors].map(c => [(c >> 10) & 31, (c >> 5) & 31, c & 31].map(to8).join(',')).join('  ')}`)
      }
      return
    }

    case 'crafting': {
      const r = exportCrafting(client)
      console.log(`Wrote ${r.images} item pictures to ${r.artDir}`)
      console.log(`Wrote ${r.hues} colours to ${r.out}`)
      return
    }

    case 'check':
      return check(client)

    default:
      throw new Error(`Unknown command ${command}. Run npm run uo -- help`)
  }
}

/** The wood viewer was checked in game; its hues and art should come out of the client unchanged. */
function check(client: Client) {
  const D = JSON.parse(fs.readFileSync(path.join(REPO, 'app/data/wood-colors.json'), 'utf8')) as {
    hues: Record<string, number[][]>, partialHue: number[]
    room: { wallN: number, wallW: number, post: number, floors: Record<string, number>, items: { gid: number }[] }
    lineup: { parts: number[][] }[]
  }
  let bad = 0
  for (const [n, table] of Object.entries(D.hues)) {
    const h = client.hue(+n)!
    const ok = table.every((rgb, k) => { const c = h.colors[k]!; return rgb[0] === to8((c >> 10) & 31) && rgb[1] === to8((c >> 5) & 31) && rgb[2] === to8(c & 31) })
    if (!ok) bad++, console.log(`Hue ${n}: colours differ from wood-colors.json`)
  }
  console.log(`Hues: ${Object.keys(D.hues).length} checked`)

  const gids = new Set([D.room.wallN, D.room.wallW, D.room.post, ...Object.values(D.room.floors), ...D.room.items.map(i => i.gid), ...D.lineup.flatMap(l => l.parts.map(p => p[2]!))])
  const partial = new Set(D.partialHue)
  for (const id of gids) {
    if (partial.has(id) !== client.isPartialHue(id)) bad++, console.log(`${hex(id)}: partial hue is ${client.isPartialHue(id)} in tiledata, ${partial.has(id)} in wood-colors.json`)
  }
  console.log(`Partial-hue flags: ${gids.size} checked`)

  const artDir = path.join(REPO, 'public/images/wood-colors')
  let compared = 0
  for (const f of fs.readdirSync(artDir).filter(f => f.endsWith('.png'))) {
    const id = Number.parseInt(f, 10)
    const want = decodePng(fs.readFileSync(path.join(artDir, f)))
    const art = client.art(id)
    if (!art) {
      bad++, console.log(`${f}: the client has no art ${hex(id)}`)
      continue
    }
    const got = toRgba(art)
    compared++
    if (got.width !== want.width || got.height !== want.height) {
      bad++, console.log(`${f}: ${got.width}×${got.height} from the client, ${want.width}×${want.height} in the file`)
      continue
    }
    let diff = 0
    for (let i = 0; i < got.data.length; i += 4) {
      const a = got.data[i + 3]!, b = want.data[i + 3]!
      if (!a && !b) continue
      if (a !== b || got.data[i] !== want.data[i] || got.data[i + 1] !== want.data[i + 1] || got.data[i + 2] !== want.data[i + 2]) diff++
    }
    if (diff) bad++, console.log(`${f}: ${diff} pixels differ`)
  }
  console.log(`Art: ${compared} images compared`)
  console.log(bad ? `${bad} problems` : 'All match.')
  process.exitCode = bad ? 1 : 0
}

try {
  main()
}
catch (e) {
  console.error((e as Error).message)
  process.exitCode = 1
}
