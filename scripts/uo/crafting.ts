// Exports what the crafting tables on the wiki (components/content/CraftTable.vue) need to draw
// items in the browser: every item's plain art, and every hue their colour pickers offer.
// Reads content/data/crafting/*.json; writes public/images/items/<item ID>.png and
// app/data/item-art.json. Run it after adding an item or changing its art or a colour's hue.

import fs from 'node:fs'
import path from 'node:path'
import type { Client } from './client.ts'
import { huesFingerprint, REPO } from './export.ts'
import { encodePng } from './png.ts'
import { to8, toRgba, trim } from './render.ts'

interface CraftData { colors?: { hue: number }[], items: { name: string, art?: number }[] }

const DATA_DIR = path.join(REPO, 'content/data/crafting')
const ART_DIR = path.join(REPO, 'public/images/items')
const OUT = path.join(REPO, 'app/data/item-art.json')

export function exportCrafting(client: Client) {
  const ids = new Set<number>()
  const hues = new Set<number>()
  for (const file of fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.json'))) {
    const data = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8')) as CraftData
    for (const c of data.colors ?? []) if (c.hue) hues.add(c.hue)
    for (const it of data.items) {
      if (it.art === undefined) continue
      if (!client.art(it.art)) throw new Error(`${file}: the client has no art ${it.art} for ${it.name}`)
      ids.add(it.art)
    }
  }

  // The folder holds only this command's files, so pictures no item uses any more are removed.
  fs.mkdirSync(ART_DIR, { recursive: true })
  for (const f of fs.readdirSync(ART_DIR)) if (f.endsWith('.png') && !ids.has(Number.parseInt(f, 10))) fs.rmSync(path.join(ART_DIR, f))

  const art: Record<string, { w: number, h: number, partial?: true }> = {}
  for (const id of [...ids].sort((a, b) => a - b)) {
    // Cropped to what is drawn: some art, such as effects, sits in a much larger empty tile.
    const img = toRgba(trim(client.art(id)!))
    fs.writeFileSync(path.join(ART_DIR, `${id}.png`), encodePng(img))
    art[id] = { w: img.width, h: img.height, ...(client.isPartialHue(id) ? { partial: true as const } : {}) }
  }
  const table: Record<string, number[][]> = {}
  for (const n of [...hues].sort((a, b) => a - b)) {
    table[n] = [...client.hue(n)!.colors].map(c => [to8((c >> 10) & 31), to8((c >> 5) & 31), to8(c & 31)])
  }

  const out = {
    note: 'Made by `npm run uo -- crafting` from the shard client; do not edit by hand.',
    huesMul: huesFingerprint(client),
    // How much brighter the client draws everything at full light than the art files (as the wood viewer).
    lit: 1.27,
    // Each item's art size, and whether it is partial-hue (only its grey pixels take a colour).
    art,
    // For each hue, the colours (8-bit RGB) it maps brightness 0–31 to.
    hues: table,
  }
  // One entry per line, so changes are easy to read in a diff.
  const json = `{\n${Object.entries(out).map(([k, v]) => typeof v === 'object'
    ? `  ${JSON.stringify(k)}: {\n${Object.entries(v).map(([id, x]) => `    ${JSON.stringify(id)}: ${JSON.stringify(x)}`).join(',\n')}\n  }`
    : `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`
  fs.writeFileSync(OUT, json)
  return { images: ids.size, hues: hues.size, artDir: ART_DIR, out: OUT }
}
