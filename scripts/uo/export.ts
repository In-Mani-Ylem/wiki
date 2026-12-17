// Exports a list of items (a manifest) in a set of hues: one PNG per item and hue, an
// index.html contact sheet to look them over, and export.json listing every file.

import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { type Client, hex, parseNumber } from './client.ts'
import { encodePng } from './png.ts'
import { renderPiece, upscale } from './render.ts'

const HERE = path.dirname(fileURLToPath(import.meta.url))
export const REPO = path.resolve(HERE, '../..')

/** Hues as a named set ("woods", "ores"), a list ("0,1161,2213"), a range ("1100-1120"), or a map of label → hue. */
export type HueSpec = string | number[] | Record<string, number>
export interface HueChoice { label: string, hue: number }

export interface ManifestItem {
  name: string
  group?: string
  /** One art ID… */
  art?: string | number | null
  /** …or a piece made of several tiles: [x, y, art ID, dy?]. */
  parts?: [number, number, string | number, number?][]
  /** Drawn only without a hue (it never takes its material's colour). */
  plain?: boolean
  /** Hues for this item alone, in place of the manifest's. */
  hues?: HueSpec
  /** Something left to check or fill in; items with no art are skipped. */
  todo?: string
  [extra: string]: unknown
}

export interface Manifest {
  title: string
  source?: string
  hues?: HueSpec
  items: ManifestItem[]
}

interface HueSetFile { [name: string]: { note?: string, hues: Record<string, number> } }

export function hueSets(): HueSetFile {
  const sets = JSON.parse(fs.readFileSync(path.join(HERE, 'hue-sets.json'), 'utf8')) as HueSetFile
  // The woods come from the wood viewer, whose hues were checked against crafted pieces.
  const wood = JSON.parse(fs.readFileSync(path.join(REPO, 'app/data/wood-colors.json'), 'utf8')) as { woods: { name: string, hue: number }[] }
  sets.woods = { note: 'From app/data/wood-colors.json.', hues: Object.fromEntries(wood.woods.map(w => [w.name, w.hue])) }
  return sets
}

export function resolveHues(spec: HueSpec | undefined, client: Client): HueChoice[] {
  if (spec === undefined) return [{ label: 'plain', hue: 0 }]
  if (Array.isArray(spec)) return spec.map(h => ({ label: h ? `hue ${h}` : 'plain', hue: h }))
  if (typeof spec === 'object') return Object.entries(spec).map(([label, hue]) => ({ label, hue }))
  const sets = hueSets()
  const out: HueChoice[] = []
  for (const term of spec.split(',').map(t => t.trim()).filter(Boolean)) {
    const set = sets[term]
    const range = /^(\d+)\s*-\s*(\d+)$/.exec(term)
    if (set) out.push(...Object.entries(set.hues).map(([label, hue]) => ({ label, hue })))
    else if (range) for (let h = +range[1]!; h <= +range[2]!; h++) out.push({ label: `hue ${h}`, hue: h })
    else {
      const hue = parseNumber(term)
      out.push({ label: hue ? `hue ${hue}` : 'plain', hue })
    }
  }
  for (const c of out) client.hue(c.hue) // fail early on a hue the client doesn't have
  return out
}

export const slug = (s: string) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

export function huesFingerprint(client: Client) {
  return crypto.createHash('sha256').update(fs.readFileSync(client.path('hues.mul'))).digest('hex').slice(0, 12)
}

export interface ExportOptions { out: string, hues?: HueSpec, lit?: number, only?: string, scale?: number }

export function exportManifest(client: Client, manifest: Manifest, opts: ExportOptions) {
  const dir = path.resolve(opts.out)
  fs.mkdirSync(dir, { recursive: true })
  const lit = opts.lit ?? 1
  const scale = Math.max(1, Math.floor(opts.scale ?? 1))
  const setHues = resolveHues(opts.hues ?? manifest.hues, client)
  const used = new Set<string>()
  const files: { item: string, group?: string, art: string[], hue: number, label: string, file: string, width: number, height: number }[] = []
  const rows: { item: ManifestItem, cells: { label: string, hue: number, file?: string, w?: number, h?: number, error?: string }[] }[] = []
  const skipped: string[] = []

  for (const item of manifest.items) {
    if (opts.only && !item.name.toLowerCase().includes(opts.only.toLowerCase())) continue
    const parts = item.parts?.map(([x, y, id, dy]) => [x, y, parseNumber(id), dy] as [number, number, number, number?])
      ?? (item.art !== undefined && item.art !== null ? [[0, 0, parseNumber(item.art)] as [number, number, number]] : null)
    if (!parts) {
      skipped.push(`${item.name}${item.todo ? ` (${item.todo})` : ''}`)
      continue
    }
    let base = slug(item.name) || hex(parts[0]![2]).toLowerCase()
    for (let n = 2; used.has(base); n++) base = `${slug(item.name)}-${n}`
    used.add(base)
    const hues = item.plain ? [{ label: 'plain', hue: 0 }] : item.hues !== undefined ? resolveHues(item.hues, client) : setHues
    const cells = hues.map(({ label, hue }) => {
      const file = hues.length === 1 ? `${base}.png` : `${base}-${slug(label)}.png`
      try {
        const img = upscale(renderPiece(client, parts, hue, lit), scale)
        fs.writeFileSync(path.join(dir, file), encodePng(img))
        files.push({ item: item.name, group: item.group, art: parts.map(p => hex(p[2])), hue, label, file, width: img.width, height: img.height })
        return { label, hue, file, w: img.width, h: img.height }
      }
      catch (e) {
        return { label, hue, error: (e as Error).message }
      }
    })
    rows.push({ item, cells })
  }

  const meta = {
    title: manifest.title,
    source: manifest.source,
    client: client.dir,
    huesMul: huesFingerprint(client),
    lit,
    scale,
    made: new Date().toISOString(),
  }
  fs.writeFileSync(path.join(dir, 'export.json'), `${JSON.stringify({ ...meta, skipped, files }, null, 2)}\n`)
  fs.writeFileSync(path.join(dir, 'index.html'), contactSheet(meta, setHues, rows, skipped))
  return { dir, count: files.length, skipped, errors: rows.flatMap(r => r.cells.filter(c => c.error).map(c => `${r.item.name} (${c.label}): ${c.error}`)) }
}

function contactSheet(meta: { title: string, source?: string, huesMul: string, lit: number, scale: number, made: string }, setHues: HueChoice[], rows: { item: ManifestItem, cells: { label: string, hue: number, file?: string, w?: number, h?: number, error?: string }[] }[], skipped: string[]) {
  const img = (c: { file?: string, w?: number, h?: number, label: string, hue: number, error?: string }) => c.file
    ? `<img src="${esc(c.file)}" width="${c.w! * zoom}" height="${c.h! * zoom}" title="${esc(`${c.file} · ${c.label}${c.hue ? ` (hue ${c.hue})` : ''}`)}" alt="">`
    : `<span class="err">${esc(c.error ?? '')}</span>`
  // Shown at twice the art's size, whatever size the files were saved at.
  const zoom = 2 / meta.scale
  let group: string | undefined
  const body = rows.map(({ item, cells }) => {
    const head = item.group !== group ? `<tr><th colspan="${setHues.length + 1}" class="group">${esc((group = item.group) ?? '')}</th></tr>` : ''
    const art = item.parts ? `${item.parts.length} tiles` : hex(parseNumber(item.art!))
    const name = `<th class="name">${esc(item.name)}<small>${esc(art)}${item.todo ? ` · <b>${esc(item.todo)}</b>` : ''}</small></th>`
    const same = cells.length === setHues.length && cells.every((c, i) => c.hue === setHues[i]!.hue)
    const tds = same
      ? cells.map(c => `<td>${img(c)}</td>`).join('')
      : `<td colspan="${setHues.length}" class="own">${cells.map(c => `<figure>${img(c)}<figcaption>${esc(c.label)}</figcaption></figure>`).join('')}</td>`
    return `${head}<tr>${name}${tds}</tr>`
  }).join('\n')
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(meta.title)}</title>
<style>
body { margin: 0; padding: 1.5rem; background: #12100d; color: #ece4d6; font: 14px system-ui, sans-serif; }
h1 { margin: 0 0 .25rem; font-size: 1.4rem; } p { margin: 0 0 1rem; color: #a39886; }
table { border-collapse: collapse; } th, td { border-bottom: 1px solid #3a342b; padding: 4px 6px; text-align: center; vertical-align: bottom; }
thead th { position: sticky; top: 0; background: #221f1a; text-transform: capitalize; }
th.group { text-align: left; color: #d9a441; padding-top: 14px; } th.name { text-align: left; font-weight: 500; background: #221f1a; min-width: 11rem; }
small { display: block; color: #a39886; font: 12px ui-monospace, monospace; } small b { color: #d9a441; font-weight: 500; }
img { image-rendering: pixelated; display: block; margin: auto; ${meta.lit !== 1 ? '' : 'filter: brightness(var(--lit, 1));'} }
td.own { text-align: left; } figure { display: inline-block; margin: 0 8px; text-align: center; } figcaption { color: #a39886; font-size: 12px; }
.err { color: #e46; font-size: 12px; } label { color: #a39886; }
</style></head><body>
<h1>${esc(meta.title)}</h1>
<p>${meta.source ? `${esc(meta.source)} · ` : ''}Hues.mul ${meta.huesMul} · ${meta.lit === 1 ? 'raw art' : `lit ×${meta.lit}`} · made ${esc(meta.made)}${meta.lit === 1 ? ' · <label><input type="checkbox" onchange="document.body.style.setProperty(\'--lit\', this.checked ? 1.27 : 1)"> show as lit in game</label>' : ''}</p>
${skipped.length ? `<p>Skipped, no art: ${esc(skipped.join('; '))}</p>` : ''}
<table><thead><tr><th></th>${setHues.map(h => `<th>${esc(h.label)}${h.hue ? `<small>${h.hue}</small>` : ''}</th>`).join('')}</tr></thead>
<tbody>
${body}
</tbody></table>
</body></html>
`
}
