// Exports what the crafting tables on the wiki (components/content/CraftTable.vue) need to draw
// items in the browser: every item's plain art, and every hue their colour pickers offer.
// Reads content/data/crafting/*.json; writes public/images/items/<set>/<item name>.png and
// app/data/item-art.json. Run it after adding an item or changing its art or a colour's hue.

import fs from 'node:fs'
import path from 'node:path'
import type { Client } from './client.ts'
import { huesFingerprint, REPO } from './export.ts'
import { encodePng } from './png.ts'
import { compose, to8, toRgba, trim } from './render.ts'

type Parts = [number, number, number, number?][]
interface CraftData { colors?: { hue: number }[], items: { name: string, art?: number, parts?: Parts, hue?: number }[] }

/**
 * The key a picture is looked up under in item-art.json: the item ID, or for a piece made of
 * several tiles, each tile's x.y.id[.dy] joined by _ (CraftTable.vue builds the same key).
 */
export const pieceKey = (parts: Parts) => parts.map(p => p.join('.')).join('_')

/** An item's name as a file name: "Tinker's tools" → tinkers-tools, "Small bed (south)" → small-bed-south. */
const fileSlug = (name: string) => name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const DATA_DIR = path.join(REPO, 'content/data/crafting')
const ART_DIR = path.join(REPO, 'public/images/items')
const OUT = path.join(REPO, 'app/data/item-art.json')

export function exportCrafting(client: Client) {
  const pieces = new Map<string, Parts>()
  // Each picture's file, named after the first item that shows it, in a folder for its set.
  const files = new Map<string, string>()
  const hues = new Set<number>()
  for (const file of fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.json'))) {
    const data = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8')) as CraftData
    for (const c of data.colors ?? []) if (c.hue) hues.add(c.hue)
    for (const it of data.items) {
      if (it.hue) hues.add(it.hue)
      const parts: Parts | undefined = it.parts ?? (it.art === undefined ? undefined : [[0, 0, it.art]])
      if (!parts) continue
      for (const [, , id] of parts) if (!client.art(id)) throw new Error(`${file}: the client has no art ${id} for ${it.name}`)
      const key = it.parts ? pieceKey(it.parts) : String(it.art)
      pieces.set(key, parts)
      if (!files.has(key)) files.set(key, `${file.slice(0, -5)}/${fileSlug(it.name)}`)
    }
  }

  const taken = new Map<string, string>()
  for (const [key, name] of files) {
    if (taken.has(name)) throw new Error(`Two different pictures would both be saved as ${name}.png; rename one of the items`)
    taken.set(name, key)
  }

  // The folder holds only this command's files, so pictures no item uses any more are removed.
  fs.mkdirSync(ART_DIR, { recursive: true })
  const wanted = new Set([...files.values()].map(f => `${f}.png`))
  for (const f of fs.readdirSync(ART_DIR, { recursive: true }) as string[]) {
    const rel = f.replaceAll('\\', '/')
    if (rel.endsWith('.png') && !wanted.has(rel)) fs.rmSync(path.join(ART_DIR, rel))
  }
  for (const d of fs.readdirSync(ART_DIR)) {
    const dir = path.join(ART_DIR, d)
    if (fs.statSync(dir).isDirectory() && !fs.readdirSync(dir).length) fs.rmdirSync(dir)
  }

  const art: Record<string, { file: string, w: number, h: number, partial?: true }> = {}
  for (const key of [...pieces.keys()].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
    const parts = pieces.get(key)!
    // Cropped to what is drawn: some art, such as effects, sits in a much larger empty tile.
    const img = toRgba(trim(compose(parts.map(([x, y, id, dy]) => ({ x, y, dy, art: client.art(id)! })))))
    const file = files.get(key)!
    fs.mkdirSync(path.join(ART_DIR, path.dirname(file)), { recursive: true })
    fs.writeFileSync(path.join(ART_DIR, `${file}.png`), encodePng(img))
    // A piece is partial hue (only its grey pixels take a colour) if all its tiles are.
    const partial = parts.every(([, , id]) => client.isPartialHue(id))
    art[key] = { file, w: img.width, h: img.height, ...(partial ? { partial: true as const } : {}) }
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
    // Each picture's file in public/images/items, its size, and whether it is partial-hue (only its
    // grey pixels take a colour), by item ID or tiles.
    art,
    // For each hue, the colours (8-bit RGB) it maps brightness 0–31 to.
    hues: table,
  }
  // One entry per line, so changes are easy to read in a diff.
  const json = `{\n${Object.entries(out).map(([k, v]) => typeof v === 'object'
    ? `  ${JSON.stringify(k)}: {\n${Object.entries(v).map(([id, x]) => `    ${JSON.stringify(id)}: ${JSON.stringify(x)}`).join(',\n')}\n  }`
    : `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`
  fs.writeFileSync(OUT, json)
  return { images: pieces.size, hues: hues.size, artDir: ART_DIR, out: OUT }
}
