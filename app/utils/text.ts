/** A short, fast hash of a string (32-bit FNV-1a), for comparing text without keeping it around. */
export function hashText(text: string): number {
  let hash = 0x811C9DC5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash
}
