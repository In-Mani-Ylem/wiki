// Builds a manifest from a RunUO craft definition (DefTinkering.cs, DefCarpentry.cs, …) as a
// pre-AoS shard runs it: every `Core.X` check is false, so expansion-only entries drop out.
// Art IDs come from the name's cliloc (1020000 + item ID) or, failing that, from a tiledata item
// with the same name. Whatever can't be found is kept with a `todo` to fill in by hand.

import type { Client } from './client.ts'
import type { Manifest, ManifestItem } from './export.ts'

/** A material: how many, its type and the cliloc the menu names it by. */
interface Material { amount: number, type: string, label: number }
interface Entry { type: string, group: number, name: number, skill: [number, number], materials: Material[] }

/** Every AddCraft call the pre-AoS code path reaches, in menu order, with the AddRes calls after it. */
export function parseCraftDef(src: string): Entry[] {
  const code = src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
    // `Core.ML ? a : b` is b before any expansion.
    .replace(/Core\.[\w.]+\s*\?\s*[^:,()]+:\s*/g, '')
  const entries: Entry[] = []
  const stack: { active: boolean, ifValue: boolean | null }[] = []
  let pending: boolean | null = null // the condition of an `if`/`else` waiting for its body
  let lastIf: boolean | null = null // the value of the if-block that just closed, for `else`
  const active = () => stack.every(s => s.active) && pending !== false

  const balanced = (start: number) => {
    let depth = 0
    for (let i = start; i < code.length; i++) {
      if (code[i] === '(') depth++
      else if (code[i] === ')' && --depth === 0) return i
    }
    return code.length
  }

  for (let i = 0; i < code.length;) {
    const rest = code.slice(i, i + 16)
    const ifm = /^if\s*\(/.exec(rest)
    if (ifm && !/\w/.test(code[i - 1] ?? '')) {
      const open = code.indexOf('(', i)
      const close = balanced(open)
      const cond = code.slice(open + 1, close).trim()
      const value = !cond.includes('Core.') ? true : cond.startsWith('!') && !/[|&]/.test(cond)
      pending = pending === null ? value : pending && value
      i = close + 1
      continue
    }
    if (/^else\b/.test(rest)) {
      pending = lastIf === null ? true : !lastIf
      i += 4
      continue
    }
    const c = code[i]!
    if (c === '{') {
      stack.push({ active: pending !== false, ifValue: pending })
      pending = null
    }
    else if (c === '}') {
      lastIf = stack.pop()?.ifValue ?? null
    }
    else if (c === ';') {
      pending = null
      lastIf = null
    }
    else if (/^Add(Craft|Res)\s*\(/.test(rest) && !/\w/.test(code[i - 1] ?? '')) {
      const open = code.indexOf('(', i)
      const close = balanced(open)
      if (active()) {
        const args = splitArgs(code.slice(open + 1, close))
        const typeOf = (a?: string) => /typeof\s*\(\s*(\w+)\s*\)/.exec(a ?? '')?.[1]
        const num = (a?: string) => Number.parseFloat(/-?\d+(\.\d+)?/.exec(a ?? '')?.[0] ?? 'NaN')
        const type = typeOf(args[0])
        if (rest.startsWith('AddCraft') && type) {
          const material = typeOf(args[5])
          entries.push({
            type,
            group: num(args[1]),
            name: num(args[2]),
            skill: [num(args[3]), num(args[4])],
            materials: material ? [{ amount: num(args[7]), type: material, label: num(args[6]) }] : [],
          })
        }
        // AddRes( index, typeof( Gears ), 1044254, 1, … ) adds to the AddCraft just before it.
        const res = typeOf(args[1])
        if (rest.startsWith('AddRes') && res && entries.length) entries.at(-1)!.materials.push({ amount: num(args[3]), type: res, label: num(args[2]) })
      }
      i = close + 1
      continue
    }
    i++
  }
  return entries
}

function splitArgs(s: string) {
  const out: string[] = []
  let depth = 0, cur = ''
  for (const ch of s) {
    if (ch === '(') depth++
    if (ch === ')') depth--
    if (ch === ',' && !depth) {
      out.push(cur.trim())
      cur = ''
    }
    else cur += ch
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}

/**
 * What RunUO's item scripts say about each class: the art its parameterless constructor passes to
 * `base(…)` or sets as ItemID, its base class, and for add-ons their tiles and deed. A constructor
 * that hands on to `this(…)` usually passes an amount (`Axle() : this( 1 )`), not art, so the art
 * is then taken from the constructor that calls `base(…)` with a number.
 */
export interface ScriptIndex { art(type: string): number | null, parts(deedType: string): [number, number, number, number][] | null }

export function indexScripts(dir: string, readDir: (d: string) => string[], read: (f: string) => string): ScriptIndex {
  // A component is [x, y, art or the class whose art it is, z].
  type Component = [number, number, number | string, number]
  const classes = new Map<string, { base: string, art: number | null, ctorBase: boolean, components: Component[], addon?: string }>()
  const num = (s: string) => (s.startsWith('0x') || s.startsWith('0X') ? Number.parseInt(s, 16) : Number.parseInt(s, 10))
  for (const file of readDir(dir).filter(f => f.endsWith('.cs'))) {
    const src = read(file).replace(/\/\/.*$/gm, '')
    const decls = [...src.matchAll(/class\s+(\w+)\s*:\s*(\w+)/g)]
    decls.forEach((m, i) => {
      const name = m[1]!
      const body = src.slice(m.index, decls[i + 1]?.index ?? src.length)
      const ctor = new RegExp(`public\\s+${name}\\s*\\(\\s*\\)\\s*(?::\\s*(base|this)\\s*\\(([^)]*)\\))?\\s*\\{([^}]*)\\}`).exec(body)
      let art: number | null = null
      const isNumber = (s?: string) => !!s && /^(0x[0-9a-f]+|\d+)$/i.test(s)
      const first = ctor?.[2]?.split(',')[0]?.trim()
      if (ctor?.[1] === 'base' && isNumber(first)) art = num(first!)
      else if (ctor?.[1] === 'this') {
        const other = new RegExp(`public\\s+${name}\\s*\\([^)]+\\)\\s*:\\s*base\\s*\\(\\s*(0x[0-9a-f]+|\\d+)`, 'i').exec(body)
        if (other) art = num(other[1]!)
      }
      const set = ctor ? /ItemID\s*=\s*(0x[0-9a-f]+|\d+)\s*;/i.exec(ctor[3] ?? '') : null
      if (set) art = num(set[1]!)
      // `new AddonComponent( 0xA63 )`, `new PickpocketDip( 0x1EC3 )` or `new BallotBox()`.
      const components = [...body.matchAll(/AddComponent\s*\(\s*new\s+(\w+)\s*\(([^)]*)\)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*\)/g)]
        .map((c) => {
          const arg = c[2]!.split(',')[0]!.trim()
          return [num(c[3]!), num(c[4]!), /^(0x[0-9a-f]+|\d+)$/i.test(arg) ? num(arg) : c[1]!, num(c[5]!)] as Component
        })
      const addon = /BaseAddon\s+Addon\s*\{\s*get\s*\{\s*return\s+new\s+(\w+)\s*\(/.exec(body)?.[1]
      classes.set(name, { base: m[2]!, art, ctorBase: !ctor || ctor[1] !== 'this' || art === null, components, addon })
    })
  }
  const art = (type: string, depth = 0): number | null => {
    const c = classes.get(type)
    if (!c || depth > 8) return null
    return c.art ?? (c.ctorBase || !c.components.length ? art(c.base, depth + 1) : null)
  }
  return {
    art: type => art(type),
    parts: (deed) => {
      const addon = classes.get(deed)?.addon
      const comps = addon ? classes.get(addon)?.components : undefined
      if (!comps?.length) return null
      // Tiles as [x, y, id, dy]: each step of z lifts the art 4 pixels.
      const tiles = comps.map(([x, y, id, z]) => [x, y, typeof id === 'number' ? id : art(id), -z * 4] as const)
      return tiles.every(t => t[2] !== null) ? tiles.map(([x, y, id, dy]) => [x, y, id!, dy] as [number, number, number, number]) : null
    },
  }
}

const plainName = (s: string) => s.toLowerCase().replace(/^(a|an|the)\s+/, '').replace(/\s+/g, ' ').trim()
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function craftManifest(client: Client, src: string, title: string, source: string, scripts?: ScriptIndex): Manifest {
  const cliloc = client.cliloc
  const byName = new Map<string, number[]>()
  client.items.forEach((it) => {
    if (!it.name) return
    const k = plainName(it.name)
    byName.set(k, [...(byName.get(k) ?? []), it.id])
  })
  // Types listed as taking their material's colour (tinkering has one); without a list, all do.
  const colorables = /Colorables\s*=\s*new\s+Type\s*\[\s*\]\s*\{([^}]*)\}/.exec(src)?.[1]
  const colored = colorables ? new Set([...colorables.matchAll(/typeof\s*\(\s*(\w+)\s*\)/g)].map(m => m[1]!)) : null

  const seen = new Set<string>()
  const items: ManifestItem[] = []
  for (const e of parseCraftDef(src)) {
    // The same item can be made two ways (clock parts from ingots, or from an axle and springs).
    if (seen.has(`${e.type} ${e.group}`)) continue
    seen.add(`${e.type} ${e.group}`)
    const text = cliloc.get(e.name) ?? e.type
    const item: ManifestItem = { name: capital(text), group: cliloc.get(e.group) ?? String(e.group), type: e.type, art: null }
    const scripted = scripts?.art(e.type)
    const deedParts = /Deed$/.test(e.type) ? scripts?.parts(e.type) : null
    if (deedParts) {
      delete item.art
      item.parts = deedParts.map(([x, y, id, dy]) => (dy ? [x, y, `0x${id.toString(16).toUpperCase()}`, dy] : [x, y, `0x${id.toString(16).toUpperCase()}`]))
    }
    else if (scripted && client.art(scripted) && !/Deed$/.test(e.type)) item.art = `0x${scripted.toString(16).toUpperCase()}`
    else if (e.name >= 1020000 && e.name < 1020000 + client.items.length && client.art(e.name - 1020000)) item.art = `0x${(e.name - 1020000).toString(16).toUpperCase()}`
    else {
      const ids = (byName.get(plainName(text)) ?? []).filter(id => client.art(id))
      if (ids.length) {
        item.art = `0x${ids[0]!.toString(16).toUpperCase()}`
        item.todo = ids.length > 1 ? `matched by name; also ${ids.slice(1, 4).map(id => `0x${id.toString(16).toUpperCase()}`).join(', ')}` : 'matched by name'
      }
      else item.todo = 'no art found'
    }
    if (/Deed$/.test(e.type)) {
      item.plain = true
      if (!deedParts) item.todo = 'made as a deed: list the add-on\'s tiles as parts'
    }
    else if (colored && !colored.has(e.type)) item.plain = true
    item.skill = e.skill
    item.materials = e.materials.map(m => `${m.amount} ${cliloc.get(m.label) ?? m.type}`)
    items.push(item)
  }
  return { title, source, items }
}
