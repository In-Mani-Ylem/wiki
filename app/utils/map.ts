/** One point on the map, as written in the markers list of a JSON file in content/map/data/. */
export interface MapMarker {
  type: string
  name: string
  /** In-game tile coordinates, which are also pixels on the map image. */
  x: number
  y: number
  /** Popup page: the name of a file in content/map/, without ".md". */
  content?: string
  note?: string
  /** A wiki page about the place, linked from the popup. */
  link?: string
}

/** A place name written on the map, from the labels list of a JSON file in content/map/labels/. */
export interface MapLabel {
  name: string
  /** In-game tile coordinates of the middle of the name. */
  x: number
  y: number
  /** Lowest zoom it shows at; LABEL_MIN_ZOOM if not given. */
  zoom?: number
  /** What it names, for its lettering: water is blue, mountains are spaced capitals. */
  kind?: 'water' | 'mountain'
  /** "small" for small features (lakes, groves, single spots): smaller lettering. */
  size?: 'small'
}

/**
 * Zoom from which labels show, unless they set their own. 0 shows the map image pixel for pixel,
 * each step down halves it; the whole map fits a laptop screen at about -2.5. At -1 an island
 * of 100 tiles is 50 pixels across.
 */
export const LABEL_MIN_ZOOM = -1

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
  image: 'images/worldmap.webp',
  width: 6144,
  height: 4096,
  background: '#003952',
}

/**
 * Size of marker icons on screen, in pixels: the size of the images in public/images/icons/,
 * so they show pixel for pixel. Icons are centred on their coordinate.
 */
export const MARKER_ICON_SIZE = 31

/**
 * Marker types drawn differently from the rest: `size` is the [width, height] of an icon image
 * that is not MARKER_ICON_SIZE square, so it still shows pixel for pixel; `scale` makes the icon
 * that many times bigger (whole numbers keep the pixel art sharp); `onTop` draws it above every
 * other icon.
 */
export const MARKER_TYPE_STYLE: Record<string, { size?: [number, number], scale?: number, onTop?: boolean }> = {
  city: { scale: 2, onTop: true },
  landmark: { size: [44, 41] },
}

/** Folder in public/ that holds the marker icons. */
export const MARKER_ICON_DIR = 'images/icons/'

/** Icon for each marker type: a file in MARKER_ICON_DIR. Types not listed here use DEFAULT_ICON. */
export const MARKER_ICONS: Record<string, string> = {
  'city': 'TOWN.png',
  'moongate': 'MOONGATE.png',
  'dungeon': 'DUNGEON.png',
  'lost-lands-passage': 'EXIT.png',
  'graveyard': 'GRAVEYARD.png',
  'shrine': 'SHRINE.png',
  'enemy-camp': 'MOB1NM.png',
  'landmark': 'ORDERSHIELD.png',
  'notable-location': 'GUILD.png',
  'player-home': 'HOUSE.png',
  // NPCs: Vendors
  'tinker': 'TINKER.png',
  'carpenter': 'CARPENTER.png',
  'armorer': 'ARMS.png',
  'blacksmith': 'BLACKSMITH.png',
  'musical-instrument': 'BARD.png',
  'healer': 'HEALER.png',
  'butcher': 'BUTCHER.png',
  'provisioner': 'PROVISIONER.png',
  'reagents': 'REAGENTS.png',
  'baker': 'BAKER.png',
  'beekeeper': 'BEEKEEPER.png',
  'bowyer': 'BOWYER.png',
  'farmer': 'FARMER.png',
  'fletcher': 'FLETCHER.png',
  'glassblower': 'MERCHANTSGUILD.png',
  'jeweler': 'JEWELER.png',
  'mage': 'MAGE.png',
  'painter': 'PAINTER.png',
  'shipwright': 'SHIPWRIGHT.png',
  'stonemason': 'CARPENTER.png', // Only one is in cove and is also a carpenter
  'tailor': 'TAILOR.png',
  'tanner': 'TANNER.png',
  'real-estate': 'REALESTATE.png',
  // NPCs: Services
  'bank': 'BANK.png',
  'inn-keeper': 'INN.png',
  'tavern': 'TAVERN.png',
  'stable': 'STABLE.png',
  'library': 'LIBRARY.png',
  'theater': 'THEATER.png',
  'veterinarian': 'HEALERSGUILD.png', // no vet icon in the set
  // NPCs: Guilds
  'warriors-guild': 'WARRIORSGUILD.png',
  'rangers-guild': 'ARCHERSGUILD.png',
  'fishermens-guild': 'FISHERMANSGUILD.png',
  'sorcerers-guild': 'SORCERERSGUILD.png',
  'miners-guild': 'MINERSGUILD.png',
  'merchants-guild': 'MERCHANTSGUILD.png',
  'thieves-guild': 'THIEVESGUILD.png',
  'tinkers-guild': 'TINKERSGUILD.png',
}

/** Icon for marker types not in MARKER_ICONS, such as a new type before it has its own. */
export const DEFAULT_ICON = 'POINTOFINTEREST.png'

/** The marker types shown when someone first opens the map; the rest start unticked. */
export const DEFAULT_SHOWN_TYPES = ['city', 'moongate', 'dungeon']

/** The file in public/ to show for a marker type. */
export function markerIcon(type: string): string {
  return MARKER_ICON_DIR + (MARKER_ICONS[type] ?? DEFAULT_ICON)
}

export interface MarkerCategory {
  /** Shown in the filter list. */
  label: string
  /** Marker types directly in this category: the `type` used in the JSON file, and its name. */
  types?: Record<string, string>
  /** Categories inside this one (NPCs → Vendors, Services), each with its own checkbox. */
  groups?: MarkerCategory[]
}

/**
 * The filter list. The map page sorts each level alphabetically, so the order here does not
 * matter. A category with several types or groups gets a checkbox for
 * the whole category and can be opened to pick from what is inside. Types used in the JSON
 * files but not listed here get a category of their own, shown capitalised ("shrine" → "Shrine").
 */
export const MARKER_CATEGORIES: MarkerCategory[] = [
  { label: 'Cities', types: { city: 'City' } },
  { label: 'Moongates', types: { moongate: 'Moongate' } },
  { label: 'Dungeons', types: { dungeon: 'Dungeon' } },
  { label: 'Lost Lands Passages', types: { 'lost-lands-passage': 'Lost Lands Passage' } },
  { label: 'Graveyards', types: { graveyard: 'Graveyard' } },
  { label: 'Shrines', types: { shrine: 'Shrine' } },
  { label: 'Enemy Camps', types: { 'enemy-camp': 'Enemy Camp' } },
  { label: 'IMY Landmarks', types: { landmark: 'IMY Landmark' } },
  { label: 'Player Homes', types: { 'player-home': 'Player Home' } },
  {
    label: 'NPCs',
    groups: [
      {
        label: 'Vendors',
        types: {
          'tinker': 'Tinker',
          'carpenter': 'Carpenter',
          'armorer': 'Armorer',
          'blacksmith': 'Blacksmith',
          'mayor': 'Mayor',
          'musical-instrument': 'Musical Instrument',
          'healer': 'Healer',
          'butcher': 'Butcher',
          'provisioner': 'Provisioner',
          'reagents': 'Reagents',
          'baker': 'Baker',
          'beekeeper': 'Beekeeper',
          'bowyer': 'Bowyer',
          'farmer': 'Farmer',
          'fletcher': 'Fletcher',
          'glassblower': 'Glassblower',
          'jeweler': 'Jeweler',
          'mage': 'Mage',
          'painter': 'Painter',
          'shipwright': 'Shipwright',
          'stonemason': 'Stonemason',
          'tailor': 'Tailor',
          'tanner': 'Tanner',
          'real-estate': 'Real Estate/Housing',
        },
      },
      {
        label: 'Services',
        types: {
          'bank': 'Bank',
          'inn-keeper': 'Inn',
          'tavern': 'Tavern',
          'stable': 'Stable',
          'library': 'Library',
          'theater': 'Theater',
          'veterinarian': 'Veterinarian',
        },
      },
      {
        label: 'Guilds',
        types: {
          'warriors-guild': 'Warriors',
          'rangers-guild': 'Rangers',
          'fishermens-guild': 'Fishermen',
          'sorcerers-guild': 'Mages',
          'miners-guild': 'Miners',
          'merchants-guild': 'Merchants',
          'thieves-guild': 'Thieves',
          'tinkers-guild': 'Tinkers',
        },
      },
    ],
  },
  { label: 'Notable Locations', types: { 'notable-location': 'Notable Location' } },
]

function capitalise(type: string): string {
  return type.charAt(0).toUpperCase() + type.slice(1).replace(/-/g, ' ')
}

/** One checkbox in the map's filter list, with the boxes nested under it. */
export interface MapFilterNode {
  id: string
  label: string
  /** How many markers it covers. */
  count: number
  /** Every marker type it turns on and off. */
  types: string[]
  children: MapFilterNode[]
}

/** Every marker type in a category, including those in its groups. */
export function categoryTypes(category: MarkerCategory): string[] {
  return [...Object.keys(category.types ?? {}), ...(category.groups ?? []).flatMap(categoryTypes)]
}

/** The configured categories, plus one for each type in the markers that is not in any. */
export function markerCategories(markers: MapMarker[]): MarkerCategory[] {
  const known = new Set(MARKER_CATEGORIES.flatMap(categoryTypes))
  const extra = [...new Set(markers.map(m => m.type))].filter(t => !known.has(t))
  return [...MARKER_CATEGORIES, ...extra.map(t => ({ label: capitalise(t), types: { [t]: capitalise(t) } }))]
}

/** The innermost category that lists a type. */
function categoryOf(type: string, categories = MARKER_CATEGORIES): MarkerCategory | undefined {
  for (const category of categories) {
    if (category.types && type in category.types) return category
    const inner = categoryOf(type, category.groups ?? [])
    if (inner) return inner
  }
}

/** What kind of place a marker is, for search results: "Moongates", "Vendors · Tinker". */
export function markerKindLabel(type: string): string {
  const category = categoryOf(type)
  if (!category?.types) return capitalise(type)
  return Object.keys(category.types).length > 1 ? `${category.label} · ${category.types[type]}` : category.label
}

/**
 * The path of a marker's popup page. Accepts "bucs-moongate", "/bucs-moongate",
 * "map/bucs-moongate.md" and the like, all meaning content/map/bucs-moongate.md.
 */
export function mapNotePath(content: string): string {
  const name = content.trim().replace(/^[\\/]+/, '').replace(/^map[\\/]/, '').replace(/\.md$/, '')
  return `/map/${name}`
}

/** The marker a link to (x, y) means: one within 2 tiles of it. */
export function markerNear(markers: MapMarker[], x: number, y: number): MapMarker | undefined {
  return markers.find(m => Math.abs(m.x - x) <= 2 && Math.abs(m.y - y) <= 2)
}

/** Whole-tile coordinates, as the game shows them. */
export function toTile(value: number): number {
  return Math.floor(value)
}
