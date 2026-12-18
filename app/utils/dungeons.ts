// Dungeon pages: content/gameplay/dungeons/<name>.md, with a `dungeon` block (content.config.ts).

export const DUNGEONS_PATH = '/gameplay/dungeons'

export interface DungeonBounds { x: number, y: number, width: number, height: number }

export interface DungeonLevel {
  name: string
  bounds: DungeonBounds
  /** Parts of `bounds` that belong to another level, darkened on the map. */
  hide?: DungeonBounds[]
  spawn_source?: 'imy' | 'stratics'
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

/** The level's place in the URL: ?level=2 for the second tab. Levels are counted from 1. */
export const levelParam = (index: number) => String(index + 1)

/**
 * Where each creature appears, from every dungeon page: Bestiary page name → the levels.
 * Used by the Bestiary ("Found in") and the dungeon overview's creature search.
 */
export function spawnIndex(pages: { path: string, title: string, dungeon?: Dungeon | null }[]) {
  const index = new Map<string, { path: string, dungeon: string, level: string, levelIndex: number, source?: string }[]>()
  for (const page of pages) {
    page.dungeon?.levels.forEach((level, levelIndex) => {
      for (const name of level.spawn ?? []) {
        const slug = creatureSlug(name)
        const list = index.get(slug) ?? []
        list.push({ path: page.path, dungeon: page.title, level: level.name, levelIndex, source: level.spawn_source })
        index.set(slug, list)
      }
    })
  }
  return index
}
