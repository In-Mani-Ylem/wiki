// Draws art in a hue the way the client (and UOFiddler's Ultima SDK) does: each pixel's red
// channel (0–31) picks one of the hue's 32 colours. Partial-hue art only colours grey pixels.

import type { Art, Client, Hue } from './client.ts'
import type { Rgba } from './png.ts'

/** 5-bit to 8-bit, as the wood viewer's tables and the client's files agree. */
export const to8 = (v: number) => Math.floor(v * 255 / 31)

export function applyHue(art: Art, hue: Hue | undefined, partial: boolean): Art {
  if (!hue) return art
  const out = new Uint16Array(art.pixels.length)
  art.pixels.forEach((c, i) => {
    if (!c) return
    const r = (c >> 10) & 31, g = (c >> 5) & 31, b = c & 31
    out[i] = !partial || (r === g && g === b) ? 0x8000 | hue.colors[r]! : c
  })
  return { width: art.width, height: art.height, pixels: out }
}

/**
 * One piece made of several tiles (a bed, a large table), laid out as the client places them:
 * tile x runs down-right and y down-left, each 44×44 diamond's art standing on its bottom.
 * `dy` nudges a part up or down. Parts are drawn back to front.
 */
export interface Part { x: number, y: number, art: Art, dy?: number }

export function compose(parts: Part[]): Art {
  if (parts.length === 1 && !parts[0]!.dy) return parts[0]!.art
  const placed = [...parts]
    .sort((a, b) => a.x + a.y - (b.x + b.y))
    .map(p => ({ art: p.art, sx: (p.x - p.y) * 22 + 22 - (p.art.width >> 1), sy: (p.x + p.y) * 22 + 44 - p.art.height + (p.dy ?? 0) }))
  const minX = Math.min(...placed.map(p => p.sx)), minY = Math.min(...placed.map(p => p.sy))
  const width = Math.max(...placed.map(p => p.sx + p.art.width)) - minX
  const height = Math.max(...placed.map(p => p.sy + p.art.height)) - minY
  const pixels = new Uint16Array(width * height)
  for (const { art, sx, sy } of placed) {
    for (let y = 0; y < art.height; y++) {
      for (let x = 0; x < art.width; x++) {
        const c = art.pixels[y * art.width + x]!
        if (c) pixels[(sy - minY + y) * width + sx - minX + x] = c
      }
    }
  }
  return { width, height, pixels }
}

/**
 * Crops a picture to the pixels that are drawn, dropping the empty space around them. A lone
 * pixel with nothing drawn next to it (some effects, such as the fire column, have a marker pixel
 * far from the picture) is left out.
 */
export function trim(art: Art): Art {
  const { width: w, height: h, pixels: px } = art
  const lone = (x: number, y: number) => {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy
        if ((dx || dy) && nx >= 0 && ny >= 0 && nx < w && ny < h && px[ny * w + nx]) return false
      }
    }
    return true
  }
  let minX = art.width, minY = art.height, maxX = -1, maxY = -1
  art.pixels.forEach((c, i) => {
    if (!c) return
    const x = i % art.width, y = Math.floor(i / art.width)
    if (lone(x, y)) return
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  })
  if (maxX < 0) return art
  const width = maxX - minX + 1, height = maxY - minY + 1
  const pixels = new Uint16Array(width * height)
  for (let y = 0; y < height; y++) pixels.set(art.pixels.subarray((minY + y) * art.width + minX, (minY + y) * art.width + minX + width), y * width)
  return { width, height, pixels }
}

/**
 * To 8-bit RGBA with see-through background. `lit` brightens every pixel the way the wood
 * viewer does (1.27 matches the client at full light); 1 gives the raw art, as UOFiddler exports it.
 */
export function toRgba(art: Art, lit = 1): Rgba {
  const data = new Uint8Array(art.width * art.height * 4)
  const level = (v: number) => Math.min(255, Math.round(to8(v) * lit))
  art.pixels.forEach((c, i) => {
    if (!c) return
    data[i * 4] = level((c >> 10) & 31)
    data[i * 4 + 1] = level((c >> 5) & 31)
    data[i * 4 + 2] = level(c & 31)
    data[i * 4 + 3] = 255
  })
  return { width: art.width, height: art.height, data }
}

/** Enlarges a picture by a whole number, pixel for pixel, so it stays crisp on a page. */
export function upscale(img: Rgba, n: number): Rgba {
  if (n <= 1) return img
  const width = img.width * n, height = img.height * n
  const data = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const from = (Math.floor(y / n) * img.width + Math.floor(x / n)) * 4
      data.set(img.data.subarray(from, from + 4), (y * width + x) * 4)
    }
  }
  return { width, height, data }
}

/** A piece (one art ID, or [x, y, id, dy?] tiles) in a hue, ready to save. */
export function renderPiece(client: Client, parts: [number, number, number, number?][], hueNumber: number, lit = 1): Rgba {
  const hue = client.hue(hueNumber)
  return toRgba(compose(parts.map(([x, y, id, dy]) => {
    const art = client.art(id)
    if (!art) throw new Error(`The client has no art for item ${id} (0x${id.toString(16).toUpperCase()})`)
    return { x, y, dy, art: applyHue(art, hue, client.isPartialHue(id)) }
  })), lit)
}
