/** One point on the map, as written in content/map/<facet>.json. */
export interface MapMarker {
  type: string
  name: string
  /** In-game tile coordinates, which are also pixels on the map image. */
  x: number
  y: number
  /** Popup page: the name of a file in content/map/, without ".md". */
  content?: string
  note?: string
}

export interface MapFacet {
  name: string
  /** File in public/, without a leading slash. */
  image: string
  width: number
  height: number
  /** Shown around the image and while it loads; the colour of the sea. */
  background: string
}

export const FELUCCA: MapFacet = {
  name: 'Felucca',
  image: 'map/felucca.webp',
  width: 6144,
  height: 4096,
  background: '#003952',
}

/** Size of marker icons on screen, in pixels. Icons are centred on their coordinate. */
export const MARKER_ICON_SIZE = 28

/**
 * Icon for each marker type: a file in public/map/icons/. Types not listed here use the
 * placeholder. Square images work best, at least MARKER_ICON_SIZE pixels (twice that for
 * sharp icons on high-resolution screens).
 */
export const MARKER_ICONS: Record<string, string> = {
  // moongate: 'moongate.png',
}
export const PLACEHOLDER_ICON = 'placeholder.svg'

/** Names for the filter list. Types not listed here are shown capitalised ("shrine" → "Shrine"). */
export const MARKER_TYPE_LABELS: Record<string, string> = {
  moongate: 'Moongates',
  dungeon: 'Dungeons',
}

export function markerTypeLabel(type: string): string {
  return MARKER_TYPE_LABELS[type] ?? type.charAt(0).toUpperCase() + type.slice(1)
}

/**
 * The path of a marker's popup page. Accepts "bucs-moongate", "/bucs-moongate",
 * "map/bucs-moongate.md" and the like, all meaning content/map/bucs-moongate.md.
 */
export function mapNotePath(content: string): string {
  const name = content.trim().replace(/^[\\/]+/, '').replace(/^map[\\/]/, '').replace(/\.md$/, '')
  return `/map/${name}`
}

/** Whole-tile coordinates, as the game shows them. */
export function toTile(value: number): number {
  return Math.floor(value)
}
