// A small PNG writer and reader (8-bit RGBA out; 8-bit RGB, RGBA or palette in), so the
// exporter needs no image library.

import zlib from 'node:zlib'

export interface Rgba { width: number, height: number, data: Uint8Array }

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])

function chunk(type: string, data: Buffer) {
  const head = Buffer.alloc(8)
  head.writeUInt32BE(data.length, 0)
  head.write(type, 4, 'latin1')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(zlib.crc32(data, zlib.crc32(head.subarray(4))) >>> 0, 0)
  return Buffer.concat([head, data, crc])
}

export function encodePng({ width, height, data }: Rgba): Buffer {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) Buffer.from(data.buffer, data.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1)
  return Buffer.concat([SIGNATURE, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
}

export function decodePng(buf: Buffer): Rgba {
  if (!buf.subarray(0, 8).equals(SIGNATURE)) throw new Error('Not a PNG')
  let width = 0, height = 0, depth = 0, type = 0
  let palette: Buffer | undefined, trns: Buffer | undefined
  const idat: Buffer[] = []
  for (let pos = 8; pos < buf.length;) {
    const len = buf.readUInt32BE(pos)
    const kind = buf.toString('latin1', pos + 4, pos + 8)
    const body = buf.subarray(pos + 8, pos + 8 + len)
    if (kind === 'IHDR') {
      width = body.readUInt32BE(0)
      height = body.readUInt32BE(4)
      depth = body[8]!
      type = body[9]!
      if (body[12]) throw new Error('Interlaced PNGs are not supported')
    }
    else if (kind === 'PLTE') palette = body
    else if (kind === 'tRNS') trns = body
    else if (kind === 'IDAT') idat.push(body)
    pos += 12 + len
  }
  const channels = ({ 2: 3, 3: 1, 6: 4 } as Record<number, number>)[type]
  if (depth !== 8 || !channels) throw new Error(`Unsupported PNG (bit depth ${depth}, colour type ${type})`)
  const raw = zlib.inflateSync(Buffer.concat(idat))
  const stride = width * channels
  const px = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1))
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? px[y * stride + x - channels]! : 0
      const b = y ? px[(y - 1) * stride + x]! : 0
      const c = x >= channels && y ? px[(y - 1) * stride + x - channels]! : 0
      let v = line[x]!
      if (filter === 1) v += a
      else if (filter === 2) v += b
      else if (filter === 3) v += (a + b) >> 1
      else if (filter === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      }
      px[y * stride + x] = v & 0xFF
    }
  }
  const data = new Uint8Array(width * height * 4)
  for (let i = 0; i < width * height; i++) {
    if (type === 6) data.set(px.subarray(i * 4, i * 4 + 4), i * 4)
    else if (type === 2) data.set([px[i * 3]!, px[i * 3 + 1]!, px[i * 3 + 2]!, 255], i * 4)
    else {
      const p = px[i]!
      data.set([palette![p * 3]!, palette![p * 3 + 1]!, palette![p * 3 + 2]!, trns && p < trns.length ? trns[p]! : 255], i * 4)
    }
  }
  return { width, height, data }
}
