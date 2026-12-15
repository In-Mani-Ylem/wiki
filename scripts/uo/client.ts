// Reads the classic (MUL) Ultima Online client files: hues, tiledata, item art and cliloc.
// The shard ships its own files (Hues.mul above all), so always point this at the shard's client.

import fs from 'node:fs'
import path from 'node:path'

export const DEFAULT_CLIENT_DIR = process.env.UO_CLIENT_DIR || 'C:/Games/Ultima Online 2D'

/** A picture as the client keeps it: ARGB1555 pixels, 0 where nothing is drawn. */
export interface Art { width: number, height: number, pixels: Uint16Array }

/** One hue: the 32 colours (RGB555) that brightness 0–31 maps to. */
export interface Hue { number: number, name: string, colors: Uint16Array }

/** A static item's line in tiledata. */
export interface TileItem { id: number, name: string, flags: number, anim: number, height: number }

export const TileFlag = {
  Wearable: 0x00400000,
  PartialHue: 0x00040000,
  Container: 0x00200000,
} as const

const HUE_COUNT = 3000
const HUE_SIZE = 88 // 32 colours, table start and end, 20-byte name
const HUE_BLOCK = 4 + 8 * HUE_SIZE
// Old (pre-High Seas) tiledata: 512 blocks of 32 land tiles, then blocks of 32 items.
const LAND_SECTION = 512 * (4 + 32 * 26)
const ITEM_SIZE = 37
const ITEM_BLOCK = 4 + 32 * ITEM_SIZE
const ART_ITEM_OFFSET = 0x4000

const cString = (buf: Buffer, start: number, end: number) => {
  const zero = buf.indexOf(0, start)
  return buf.toString('latin1', start, zero >= 0 && zero < end ? zero : end).trim()
}

export class Client {
  readonly dir: string
  private names = new Map<string, string>()
  private hueList?: Hue[]
  private itemList?: TileItem[]
  private clilocMap?: Map<number, string>
  private artIndex?: Buffer
  private artFd?: number

  constructor(dir = DEFAULT_CLIENT_DIR) {
    this.dir = dir
    if (!fs.existsSync(dir)) throw new Error(`No client folder at ${dir}. Pass --client or set UO_CLIENT_DIR.`)
    // The client's file names are in mixed case; look them up without it.
    for (const f of fs.readdirSync(dir)) this.names.set(f.toLowerCase(), f)
  }

  path(name: string) {
    const f = this.names.get(name.toLowerCase())
    if (!f) throw new Error(`${name} is not in ${this.dir}`)
    return path.join(this.dir, f)
  }

  /** All 3000 hues, in file order. Hue number n is at index n - 1. */
  get hues(): Hue[] {
    if (this.hueList) return this.hueList
    const buf = fs.readFileSync(this.path('hues.mul'))
    const list: Hue[] = []
    for (let i = 0; i < HUE_COUNT; i++) {
      const off = Math.floor(i / 8) * HUE_BLOCK + 4 + (i % 8) * HUE_SIZE
      if (off + HUE_SIZE > buf.length) break
      const colors = new Uint16Array(32)
      for (let k = 0; k < 32; k++) colors[k] = buf.readUInt16LE(off + k * 2) & 0x7FFF
      list.push({ number: i + 1, name: cString(buf, off + 68, off + 88), colors })
    }
    return (this.hueList = list)
  }

  /** A hue by the number the server and the wood viewer use (1–3000); 0 means none. */
  hue(n: number): Hue | undefined {
    if (!n) return undefined
    const h = this.hues[n - 1]
    if (!h) throw new Error(`Hue ${n} is out of range (1–${this.hues.length})`)
    return h
  }

  /** Every static item in tiledata, by item ID. */
  get items(): TileItem[] {
    if (this.itemList) return this.itemList
    const buf = fs.readFileSync(this.path('tiledata.mul'))
    const list: TileItem[] = []
    for (let block = LAND_SECTION; block + ITEM_BLOCK <= buf.length; block += ITEM_BLOCK) {
      for (let i = 0; i < 32; i++) {
        const off = block + 4 + i * ITEM_SIZE
        list.push({
          id: list.length,
          flags: buf.readUInt32LE(off),
          anim: buf.readUInt16LE(off + 10),
          height: buf[off + 16]!,
          name: cString(buf, off + 17, off + 37),
        })
      }
    }
    return (this.itemList = list)
  }

  item(id: number): TileItem | undefined {
    return this.items[id]
  }

  isPartialHue(id: number) {
    return !!((this.item(id)?.flags ?? 0) & TileFlag.PartialHue)
  }

  /** An item's art, or null if the client has none for it. */
  art(id: number): Art | null {
    if (!this.artIndex) {
      this.artIndex = fs.readFileSync(this.path('artidx.mul'))
      this.artFd = fs.openSync(this.path('art.mul'), 'r')
    }
    const idx = (ART_ITEM_OFFSET + id) * 12
    if (id < 0 || idx + 12 > this.artIndex.length) return null
    const lookup = this.artIndex.readInt32LE(idx)
    const length = this.artIndex.readInt32LE(idx + 4)
    if (lookup < 0 || length <= 0) return null
    const data = Buffer.alloc(length)
    fs.readSync(this.artFd!, data, 0, length, lookup)

    // Header, width, height, a row table, then each row as runs: skip x, draw n pixels.
    const width = data.readUInt16LE(4)
    const height = data.readUInt16LE(6)
    if (!width || !height || width >= 1024 || height >= 1024) return null
    const start = 8 + height * 2
    const pixels = new Uint16Array(width * height)
    for (let y = 0; y < height; y++) {
      let pos = start + data.readUInt16LE(8 + y * 2) * 2
      let x = 0
      for (;;) {
        const skip = data.readUInt16LE(pos)
        const run = data.readUInt16LE(pos + 2)
        pos += 4
        if (skip + run === 0) break
        x += skip
        // Stored without the alpha bit; as in the Ultima SDK, a stored 0x8000 comes out empty.
        for (let k = 0; k < run; k++, pos += 2) pixels[y * width + x++] = data.readUInt16LE(pos) ^ 0x8000
      }
    }
    return { width, height, pixels }
  }

  /** English cliloc: localized string number → text. */
  get cliloc(): Map<number, string> {
    if (this.clilocMap) return this.clilocMap
    const buf = fs.readFileSync(this.path('cliloc.enu'))
    const map = new Map<number, string>()
    for (let pos = 6; pos + 7 <= buf.length;) {
      const num = buf.readInt32LE(pos)
      const len = buf.readUInt16LE(pos + 5)
      map.set(num, buf.toString('utf8', pos + 7, pos + 7 + len))
      pos += 7 + len
    }
    return (this.clilocMap = map)
  }

  close() {
    if (this.artFd !== undefined) fs.closeSync(this.artFd)
    this.artFd = undefined
    this.artIndex = undefined
  }
}

/** Parses an item ID or hue written as 0x13B2 or 5042. */
export function parseNumber(s: string | number): number {
  if (typeof s === 'number') return s
  const t = s.trim()
  const n = /^0x[0-9a-f]+$/i.test(t) ? Number.parseInt(t, 16) : /^\d+$/.test(t) ? Number.parseInt(t, 10) : Number.NaN
  if (Number.isNaN(n)) throw new Error(`Not a number: ${s}`)
  return n
}

export const hex = (n: number) => `0x${n.toString(16).toUpperCase()}`
