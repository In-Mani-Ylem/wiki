// Dungeon pages: content/world/dungeons/<name>.md, with a `dungeon` block (content.config.ts).

export const DUNGEONS_PATH = '/world/dungeons'

export interface DungeonBounds { x: number, y: number, width: number, height: number }

export interface DungeonLevel {
  name: string
  bounds: DungeonBounds
  /** Parts of `bounds` that belong to another level, darkened on the map. */
  hide?: DungeonBounds[]
  spawn?: string[]
  description?: string
  points?: { name: string, x: number, y: number }[]
}

export interface Dungeon {
  summary?: string
  entrance?: { x: number, y: number }
  closest_gate?: string
  levels: DungeonLevel[]
}

/** A creature name as a Bestiary page name: "Lich Lord" → "lich-lord". Plurals are left to the editor. */
export const creatureSlug = (name: string) =>
  name.trim().toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/**
 * The level's name in the URL: ?level=1 for "Level 1" and so on. Other levels go by their
 * name: ?level=entrance, ?level=lost-lands-entrance, ?level=underground.
 */
export function levelParam(name: string) {
  return name.match(/^level (\d+)$/i)?.[1] ?? creatureSlug(name)
}

/**
 * Where each creature appears, from every dungeon page: Bestiary page name → the levels.
 * Used by the Bestiary ("Found in") and the dungeon overview's creature search.
 */
export function spawnIndex(pages: { path: string, title: string, dungeon?: Dungeon | null }[]) {
  const index = new Map<string, { path: string, dungeon: string, level: string, levelIndex: number }[]>()
  for (const page of pages) {
    page.dungeon?.levels.forEach((level, levelIndex) => {
      for (const name of level.spawn ?? []) {
        const slug = creatureSlug(name)
        const list = index.get(slug) ?? []
        list.push({ path: page.path, dungeon: page.title, level: level.name, levelIndex })
        index.set(slug, list)
      }
    })
  }
  return index
}
