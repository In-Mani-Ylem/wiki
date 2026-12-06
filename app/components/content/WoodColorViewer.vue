<script setup lang="ts">
// Wood Color Viewer: a furnished room drawn from the game's art, with each carpentry piece
// coloured by the wood it is made from, plus every piece in every wood.
// Based on Bludo's Wood Showroom. The data is in app/data/wood-colors.json and the art in
// public/images/wood-colors/ (one PNG per art ID, as the client draws it with no hue).
// Everything is drawn in the browser once the art has loaded; the server sends empty canvases.

import { joinURL } from 'ufo'
import woodData from '~/data/wood-colors.json'

interface Wood { name: string, hue: number, proof?: string, rare?: boolean }
interface RoomItem { name: string, group: string, x: number, y: number, gid: number, d: number, u?: string }
interface LineupRow { name: string, group: string, parts: number[][], boards: number, cost: string }
interface WoodColorData {
  woods: Wood[]
  /** Art drawn partial-hue: only its grey pixels take the colour. */
  partialHue: number[]
  /** How much brighter the client draws everything at full light than the art files. */
  lit: number
  /** Groups whose pieces never take their wood's colour. */
  fixedGroups: string[]
  room: { nx: number, ny: number, wallN: number, wallW: number, post: number, floors: Record<string, number>, items: RoomItem[] }
  boards: Record<string, number>
  lineup: LineupRow[]
  /** For each hue, the 32 colours it maps brightness 0–31 to. */
  hues: Record<string, number[][]>
}

const D = woodData as WoodColorData
const WOODS = D.woods
const FIXED = new Set(D.fixedGroups)
const PARTIAL = new Set(D.partialHue)
const GROUPS: [string, string][] = [['seating', 'Seating'], ['tables', 'Tables'], ['cabinets', 'Cabinets'], ['chests', 'Chests & crates'], ['decor', 'Stands & easel']]
const SECTION: Record<string, string> = {
  seating: 'Seating',
  tables: 'Tables',
  cabinets: 'Bookcases, drawers & armoires',
  chests: 'Chests & crates',
  decor: 'Stands & easel',
  staves: 'Kegs & barrels',
  addons: 'Add-ons (made as deeds)',
}
const PRESETS: [string, Record<string, string>, string][] = [
  ['Walnut & yew', { seating: 'walnut', tables: 'walnut', cabinets: 'yew', chests: 'yew', decor: 'walnut' }, 'Sandstone'],
  ['Jungle hall', { seating: 'cypress', tables: 'jungle', cabinets: 'walnut', chests: 'walnut', decor: 'jungle' }, 'Marble'],
  ['Cedar & oak', { seating: 'oak', tables: 'cedar', cabinets: 'cedar', chests: 'oak', decor: 'cedar' }, 'Wooden planks'],
  ['Cypress study', { seating: 'walnut', tables: 'yew', cabinets: 'cypress', chests: 'cypress', decor: 'cypress' }, 'Cobblestone'],
  ['Pale yew', { seating: 'yew', tables: 'yew', cabinets: 'yew', chests: 'cedar', decor: 'yew' }, 'Wooden boards'],
  ['Reaper & silver', { seating: 'reaper', tables: 'silver', cabinets: 'reaper', chests: 'silver', decor: 'reaper' }, 'Marble'],
  ['Walnut & silver', { seating: 'walnut', tables: 'walnut', cabinets: 'silver', chests: 'walnut', decor: 'silver' }, 'Sandstone'],
  ['All ordinary', { seating: 'ordinary', tables: 'ordinary', cabinets: 'ordinary', chests: 'ordinary', decor: 'ordinary' }, 'Wooden planks'],
]
// The wooden chest, shown for each wood in "The nine woods".
const LEGEND_ART = 0xE43
// The game's black, behind the room and the drawings.
const VOID = '#12100d'

const { app } = useRuntimeConfig()
const artUrl = (file: string) => joinURL(app.baseURL, 'images/wood-colors', file)
const woodIndex = (name: string) => WOODS.findIndex(w => w.name === name)

// ── Pieces ──────────────────────────────────────────────────────────
// A unit is one piece of furniture in the room; beds and the vanity cover several tiles.
interface Unit { id: number, key?: string, name: string, group: string, fixed: boolean, parts: RoomItem[] }
const units: Unit[] = []
const itemUnit: number[] = D.room.items.map((it) => {
  let u = it.u ? units.find(u => u.key === it.u) : undefined
  if (!u) {
    u = { id: units.length, key: it.u, name: it.name, group: it.group, fixed: FIXED.has(it.group), parts: [] }
    units.push(u)
  }
  u.parts.push(it)
  return u.id
})

// ── State ───────────────────────────────────────────────────────────
const state = reactive({
  /** Wood (index into WOODS) for each group. */
  groups: {} as Record<string, number>,
  /** Woods picked for single pieces, by unit id. */
  over: {} as Record<number, number>,
  floor: 'Sandstone',
  selected: null as number | null,
  /** The combination in use, or -1 once something is changed by hand. */
  preset: 0,
})

function applyPreset(i: number) {
  const [, groups, floor] = PRESETS[i]!
  for (const k in groups) state.groups[k] = woodIndex(groups[k]!)
  state.over = {}
  state.floor = floor
  state.preset = i
}
applyPreset(0)

const woodOf = (u: Unit) => (u.fixed ? 0 : u.id in state.over ? state.over[u.id]! : state.groups[u.group]!)

function pickGroup(group: string, wood: number) {
  state.groups[group] = wood
  state.preset = -1
}
function pickPiece(wood: number) {
  if (state.selected === null) return
  state.over[state.selected] = wood
  state.preset = -1
}
function resetPiece() {
  if (state.selected !== null) delete state.over[state.selected]
}

const selectedUnit = computed(() => (state.selected === null ? null : units[state.selected]!))
const selectedOwn = computed(() => !!selectedUnit.value && selectedUnit.value.id in state.over)

const floorItems = Object.keys(D.room.floors)
const floor = computed({
  get: () => state.floor,
  set: (value: string) => {
    state.floor = value
    state.preset = -1
  },
})

// Boards for the room, per wood, most first.
const tally = computed(() => {
  const per = new Map<number, number>()
  for (const u of units) {
    const w = woodOf(u)
    per.set(w, (per.get(w) ?? 0) + (D.boards[u.name] ?? 0))
  }
  const rows = [...per].sort((a, b) => b[1] - a[1]).map(([w, boards]) => ({ wood: WOODS[w]!, boards }))
  return { rows, total: rows.reduce((sum, r) => sum + r.boards, 0) }
})

const number = (n: number) => n.toLocaleString('en-US')

// A wood's colour for its swatch: the hue's colour at brightness 21, or plain wood.
function chipColor(w: Wood) {
  if (!w.hue) return 'rgb(176, 118, 56)'
  const [r, g, b] = D.hues[w.hue]![21]!
  return `rgb(${r}, ${g}, ${b})`
}

// ── Art ─────────────────────────────────────────────────────────────
interface Sprite { c: HTMLCanvasElement, data: ImageData }
const base = new Map<number, Sprite>()
const loaded = ref(false)
const failed = ref(false)

function canvasOf(data: ImageData) {
  const c = document.createElement('canvas')
  c.width = data.width
  c.height = data.height
  c.getContext('2d')!.putImageData(data, 0, 0)
  return c
}

async function loadArt() {
  const gids = new Set<number>([
    D.room.wallN, D.room.wallW, D.room.post, LEGEND_ART,
    ...Object.values(D.room.floors),
    ...D.room.items.map(it => it.gid),
    ...D.lineup.flatMap(l => l.parts.map(p => p[2]!)),
  ])
  await Promise.all([...gids].map(gid => new Promise<void>((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const ctx = c.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      base.set(gid, { c, data: ctx.getImageData(0, 0, c.width, c.height) })
      resolve()
    }
    img.onerror = () => reject(new Error(`Missing art ${gid}`))
    img.src = artUrl(`${gid}.png`)
  })))
}

// A piece's art in a hue, as the client draws it: each pixel's brightness (0–31) picks a
// colour from the hue. Partial-hue art only colours its grey pixels.
const sprites = new Map<string, Sprite>()
function sprite(gid: number, hue: number): Sprite {
  const key = `${gid}:${hue}`
  const cached = sprites.get(key)
  if (cached) return cached
  const b = base.get(gid)!
  if (!hue) {
    sprites.set(key, b)
    return b
  }
  const table = D.hues[hue]!
  const partial = PARTIAL.has(gid)
  const src = b.data.data
  const out = new ImageData(b.data.width, b.data.height)
  const o = out.data
  for (let i = 0; i < src.length; i += 4) {
    if (!src[i + 3]) continue
    let r = src[i]!, g = src[i + 1]!, bl = src[i + 2]!
    const r5 = Math.round(r * 31 / 255), g5 = Math.round(g * 31 / 255), b5 = Math.round(bl * 31 / 255)
    if (!partial || (r5 === g5 && g5 === b5)) [r, g, bl] = table[r5] as [number, number, number]
    o[i] = r
    o[i + 1] = g
    o[i + 2] = bl
    o[i + 3] = 255
  }
  const s = { c: canvasOf(out), data: out }
  sprites.set(key, s)
  return s
}

// ── Room ────────────────────────────────────────────────────────────
// Tiles are 44×44 diamonds; x runs down-right and y down-left from the top corner.
const { nx: NX, ny: NY } = D.room
const OX = 22 * NY, OY = 66
const ROOM_W = 22 * (NX + NY + 2) + 40
const ROOM_H = 22 * (NX + NY) + 44 + OY + 12
const roomEl = useTemplateRef<HTMLCanvasElement>('roomEl')
let drawn: { s: Sprite, sx: number, sy: number, unit: number }[] = []

function place(s: Sprite, x: number, y: number): [number, number] {
  return [OX + (x - y) * 22 + 22 - (s.c.width >> 1), OY + (x + y) * 22 + 44 - s.c.height]
}

function diamond(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const cx = OX + (x - y) * 22 + 22, cy = OY + (x + y) * 22
  ctx.beginPath()
  ctx.moveTo(cx, cy + 1)
  ctx.lineTo(cx + 21, cy + 22)
  ctx.lineTo(cx, cy + 43)
  ctx.lineTo(cx - 21, cy + 22)
  ctx.closePath()
}

function drawRoom() {
  const cv = roomEl.value
  if (!cv || !loaded.value) return
  const ctx = cv.getContext('2d')!
  // Drawn back to front: d is the depth, x breaks ties.
  const els: { d: number, x: number, y: number, gid: number, hue: number, unit?: number }[] = []
  const floorGid = D.room.floors[state.floor]!
  for (let x = 1; x <= NX; x++) for (let y = 1; y <= NY; y++) els.push({ d: x + y - 0.5, x, y, gid: floorGid, hue: 0 })
  els.push({ d: 0, x: 0, y: 0, gid: D.room.post, hue: 0 })
  for (let x = 1; x <= NX; x++) els.push({ d: x, x, y: 0, gid: D.room.wallN, hue: 0 })
  for (let y = 1; y <= NY; y++) els.push({ d: y, x: 0, y, gid: D.room.wallW, hue: 0 })
  D.room.items.forEach((it, i) => {
    const unit = itemUnit[i]!
    els.push({ d: it.x + it.y + it.d, x: it.x, y: it.y, gid: it.gid, hue: WOODS[woodOf(units[unit]!)]!.hue, unit })
  })
  els.sort((a, b) => a.d - b.d || a.x - b.x)

  ctx.fillStyle = VOID
  ctx.fillRect(0, 0, cv.width, cv.height)
  drawn = []
  let marked = false
  for (const e of els) {
    // The selected piece's tiles are marked on the floor, under every piece.
    if (!marked && e.unit !== undefined && state.selected !== null) {
      marked = true
      ctx.save()
      ctx.strokeStyle = '#d9a441'
      ctx.lineWidth = 2
      ctx.fillStyle = 'rgba(217, 164, 65, 0.22)'
      for (const p of units[state.selected]!.parts) {
        diamond(ctx, p.x, p.y)
        ctx.fill()
        ctx.stroke()
      }
      ctx.restore()
    }
    const s = sprite(e.gid, e.hue)
    const [sx, sy] = place(s, e.x, e.y)
    ctx.drawImage(s.c, sx, sy)
    if (e.unit !== undefined) drawn.push({ s, sx, sy, unit: e.unit })
  }
}
watchEffect(drawRoom, { flush: 'post' })

// Clicking picks the frontmost piece with a solid pixel under the mouse.
function onRoomClick(ev: MouseEvent) {
  const cv = roomEl.value
  if (!cv || !loaded.value) return
  const r = cv.getBoundingClientRect()
  const px = Math.floor((ev.clientX - r.left) * cv.width / r.width)
  const py = Math.floor((ev.clientY - r.top) * cv.height / r.height)
  let hit: number | null = null
  for (let i = drawn.length - 1; i >= 0; i--) {
    const d = drawn[i]!, lx = px - d.sx, ly = py - d.sy
    if (lx < 0 || ly < 0 || lx >= d.s.data.width || ly >= d.s.data.height) continue
    if (d.s.data.data[(ly * d.s.data.width + lx) * 4 + 3]) {
      hit = d.unit
      break
    }
  }
  state.selected = hit === state.selected ? null : hit
}

// ── Small drawings: the nine woods and the lineup ───────────────────
// These never change, so they are drawn once when the art has loaded.
const canvases = new Map<string, HTMLCanvasElement>()
const keep = (key: string) => (el: unknown) => {
  if (el) canvases.set(key, el as HTMLCanvasElement)
  else canvases.delete(key)
}

/** Draws a piece (one or more tiles) in a hue, centred near the bottom of the canvas. */
function drawPiece(c: HTMLCanvasElement | undefined, parts: number[][], hue: number) {
  if (!c) return
  const ctx = c.getContext('2d')!
  const maxX = Math.max(...parts.map(p => p[0]!)), maxY = Math.max(...parts.map(p => p[1]!))
  const ox = (c.width >> 1) - 22 - (maxX - maxY) * 11, oy = c.height - 50 - (maxX + maxY) * 22
  ctx.clearRect(0, 0, c.width, c.height)
  ;[...parts].sort((a, b) => (a[0]! + a[1]!) - (b[0]! + b[1]!)).forEach(([px, py, gid, dy]) => {
    const s = sprite(gid!, hue)
    ctx.drawImage(s.c, ox + (px! - py!) * 22 + 22 - (s.c.width >> 1), oy + (px! + py!) * 22 + 44 - s.c.height + (dy ?? 0))
  })
}

const pieceSize = (row: LineupRow) => (row.parts.length > 2 ? 130 : row.parts.length > 1 ? 110 : 96)

// The lineup, with a heading row wherever the group changes.
const lineup = D.lineup.map((row, i) => ({
  row,
  index: i,
  heading: i === 0 || D.lineup[i - 1]!.group !== row.group ? SECTION[row.group] ?? row.group : null,
  fixed: FIXED.has(row.group),
}))

function paintStatic() {
  WOODS.forEach((w, i) => drawPiece(canvases.get(`legend-${i}`), [[0, 0, LEGEND_ART]], w.hue))
  lineup.forEach(({ row, index, fixed }) => {
    if (fixed) drawPiece(canvases.get(`line-${index}-0`), row.parts, 0)
    else WOODS.forEach((w, i) => drawPiece(canvases.get(`line-${index}-${i}`), row.parts, w.hue))
  })
}

onMounted(async () => {
  try {
    await loadArt()
  }
  catch {
    failed.value = true
    return
  }
  loaded.value = true
  await nextTick()
  paintStatic()
})

const hint = computed(() => {
  if (failed.value) return 'The art did not load. Reload the page to try again.'
  if (!loaded.value) return 'Loading the art…'
  return state.selected === null ? 'Click a piece to change its wood alone.' : 'Click the piece again, or empty floor, to deselect.'
})

function proofLabel(w: Wood) {
  const proof = w.proof === 'crafted' ? ' · crafted' : w.proof === 'boards' ? ' · boards' : ''
  return (w.hue ? `hue ${w.hue}` : 'no hue') + proof
}
</script>

<template>
  <div
    class="wood-viewer not-prose @container grid gap-10"
    :style="{ '--lit': D.lit }"
  >
    <!-- The room, with the order sheet beside it on wide screens. -->
    <section
      class="grid items-start gap-4 @3xl:grid-cols-[minmax(0,1fr)_17rem]"
      aria-label="Room designer"
    >
      <div class="grid min-w-0 gap-2 rounded-md border border-default p-2" :style="{ background: VOID }">
        <canvas
          ref="roomEl"
          :width="ROOM_W"
          :height="ROOM_H"
          class="pixel block h-auto w-full cursor-pointer"
          aria-label="A furnished room in the chosen woods"
          @click="onRoomClick"
        />
        <p class="mx-1 mb-0.5 text-sm text-[#a39886]">
          {{ hint }}
        </p>
      </div>

      <div class="grid min-w-0 gap-5 rounded-md border border-default bg-elevated/40 p-4">
        <div class="grid gap-2">
          <span class="eyebrow">Combinations</span>
          <div class="flex flex-wrap gap-1.5">
            <UButton
              v-for="([name], i) in PRESETS"
              :key="name"
              :label="name"
              size="xs"
              :color="state.preset === i ? 'primary' : 'neutral'"
              :variant="state.preset === i ? 'soft' : 'outline'"
              :aria-pressed="state.preset === i"
              @click="applyPreset(i)"
            />
          </div>
        </div>

        <div class="grid gap-2">
          <span class="eyebrow">Wood by kind</span>
          <div
            v-for="[key, label] in GROUPS"
            :key="key"
            class="grid gap-1"
          >
            <div class="flex items-baseline justify-between gap-2 text-sm">
              <span class="text-muted">{{ label }}</span>
              <span class="font-mono text-xs capitalize">{{ WOODS[state.groups[key]!]!.name }}</span>
            </div>
            <div class="flex flex-wrap gap-1">
              <button
                v-for="(w, i) in WOODS"
                :key="w.name"
                type="button"
                class="swatch"
                :style="{ background: chipColor(w) }"
                :title="w.name"
                :aria-label="`${label}: ${w.name}`"
                :aria-pressed="state.groups[key] === i"
                @click="pickGroup(key, i)"
              />
            </div>
          </div>
        </div>

        <div
          v-if="selectedUnit"
          class="grid gap-2 rounded-md border border-dashed border-primary p-3"
        >
          <span class="eyebrow">Selected piece</span>
          <template v-if="selectedUnit.fixed">
            <span class="text-sm font-semibold">{{ selectedUnit.name }} · always plain wood</span>
            <p class="text-xs text-muted">
              {{ selectedUnit.group === 'addons'
                ? 'Made as a deed, which does not carry its boards\' colour.'
                : 'Made from staves, hoops and a lid, not boards, so it takes no wood colour.' }}
            </p>
          </template>
          <template v-else>
            <span class="text-sm font-semibold">
              {{ selectedUnit.name }} · <span class="capitalize">{{ WOODS[woodOf(selectedUnit)]!.name }}</span>{{ selectedOwn ? '' : ' (group wood)' }}
            </span>
            <div class="flex flex-wrap gap-1">
              <button
                v-for="(w, i) in WOODS"
                :key="w.name"
                type="button"
                class="swatch"
                :style="{ background: chipColor(w) }"
                :title="w.name"
                :aria-label="`${selectedUnit.name}: ${w.name}`"
                :aria-pressed="woodOf(selectedUnit) === i"
                @click="pickPiece(i)"
              />
            </div>
            <UButton
              v-if="selectedOwn"
              label="Use the group's wood"
              size="xs"
              color="neutral"
              variant="outline"
              class="justify-self-start"
              @click="resetPiece"
            />
          </template>
        </div>

        <div class="grid gap-2">
          <span class="eyebrow">Floor</span>
          <USelect
            v-model="floor"
            :items="floorItems"
            aria-label="Floor"
            size="sm"
          />
        </div>

        <div class="grid gap-2">
          <span class="eyebrow">Boards for this room</span>
          <div class="grid gap-1 font-mono text-xs tabular-nums">
            <div
              v-for="r in tally.rows"
              :key="r.wood.name"
              class="grid grid-cols-[0.75rem_1fr_auto] items-center gap-2"
            >
              <span
                class="dot"
                :style="{ background: chipColor(r.wood) }"
              />
              <span><span class="capitalize">{{ r.wood.name }}</span><span
                v-if="r.wood.rare"
                class="text-primary"
              > · rare</span></span>
              <span>{{ number(r.boards) }}</span>
            </div>
            <div class="grid grid-cols-[0.75rem_1fr_auto] items-center gap-2">
              <span />
              <span class="text-muted">{{ units.length }} pieces</span>
              <span>{{ number(tally.total) }}</span>
            </div>
          </div>
          <p class="text-xs text-muted">
            From the carpentry menu, 2 Dec 2026. Beds also take cloth and a full bookcase 10 books. A keg or barrel counts its staves and lid as ordinary boards; the hoops are extra.
          </p>
        </div>
      </div>
    </section>

    <section
      class="grid gap-3"
      aria-labelledby="wood-viewer-woods"
    >
      <h2
        id="wood-viewer-woods"
        class="text-xl font-bold text-highlighted"
      >
        The nine woods
      </h2>
      <div class="grid grid-cols-3 gap-2 @xl:grid-cols-5 @4xl:grid-cols-9">
        <div
          v-for="(w, i) in WOODS"
          :key="w.name"
          class="grid justify-items-center gap-0.5 rounded-md border border-default bg-elevated/40 p-2 text-center"
        >
          <canvas
            :ref="keep(`legend-${i}`)"
            width="64"
            height="64"
            class="pixel h-auto w-24 max-w-full"
            :aria-label="`Wooden chest in ${w.name}`"
          />
          <b class="font-semibold capitalize">{{ w.name }}</b>
          <small class="font-mono text-xs text-muted">{{ proofLabel(w) }}</small>
        </div>
      </div>
    </section>

    <section
      class="grid gap-3"
      aria-labelledby="wood-viewer-lineup"
    >
      <h2
        id="wood-viewer-lineup"
        class="text-xl font-bold text-highlighted"
      >
        Every piece in every wood
      </h2>
      <div
        class="overflow-x-auto rounded-md border border-default"
        :style="{ background: VOID }"
      >
        <table class="w-full min-w-[1020px] border-collapse text-[#ece4d6]">
          <thead>
            <tr>
              <th class="lineup-head text-left">
                Piece
              </th>
              <th
                v-for="w in WOODS"
                :key="w.name"
                class="lineup-head capitalize"
              >
                {{ w.name }}
              </th>
            </tr>
          </thead>
          <tbody>
            <template
              v-for="{ row, index, heading, fixed } in lineup"
              :key="index"
            >
              <tr v-if="heading">
                <th
                  :colspan="WOODS.length + 1"
                  class="border-b border-[#3a342b] px-2 pt-3.5 pb-1 text-left text-sm font-semibold text-[#d9a441]"
                >
                  {{ heading }}
                </th>
              </tr>
              <tr>
                <th class="w-44 border-b border-[#3a342b] bg-[#221f1a] px-2 py-1 text-left text-sm font-medium">
                  {{ row.name }}
                  <small class="block font-mono text-xs font-normal text-[#a39886]">{{ row.cost }}</small>
                </th>
                <template v-if="fixed">
                  <td class="border-b border-[#3a342b] p-1">
                    <canvas
                      :ref="keep(`line-${index}-0`)"
                      :width="pieceSize(row)"
                      :height="pieceSize(row)"
                      class="pixel mx-auto block"
                      :aria-label="row.name"
                    />
                  </td>
                  <td
                    :colspan="WOODS.length - 1"
                    class="border-b border-[#3a342b] px-3.5 text-left text-sm text-[#a39886]"
                  >
                    {{ row.group === 'addons'
                      ? 'Plain in every wood: an add-on deed does not carry its boards\' colour.'
                      : 'Plain in every wood: made from staves, not boards.' }}
                  </td>
                </template>
                <template v-else>
                  <td
                    v-for="(w, i) in WOODS"
                    :key="w.name"
                    class="border-b border-[#3a342b] p-1"
                  >
                    <canvas
                      :ref="keep(`line-${index}-${i}`)"
                      :width="pieceSize(row)"
                      :height="pieceSize(row)"
                      class="pixel mx-auto block"
                      :aria-label="`${row.name} in ${w.name}`"
                    />
                  </td>
                </template>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<style scoped>
.eyebrow {
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ui-text-muted);
}

.pixel {
  image-rendering: pixelated;
}

.swatch {
  width: 1.75rem;
  height: 1.75rem;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 4px;
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.45);
  cursor: pointer;
}
.swatch[aria-pressed='true'] {
  border-color: var(--ui-primary);
}
.swatch:focus-visible {
  outline: 2px solid var(--ui-primary);
  outline-offset: 2px;
}

.dot {
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 3px;
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.5);
}

.lineup-head {
  position: sticky;
  top: 0;
  padding: 0.5rem 0.375rem;
  border-bottom: 1px solid #3a342b;
  background: #221f1a;
  font-size: 0.8rem;
  font-weight: 600;
}

/* Drawn as lit in game: at full light the client draws every pixel brighter than the art files
   (by D.lit, measured against in-game screenshots). */
.wood-viewer canvas,
.wood-viewer .swatch,
.wood-viewer .dot {
  filter: brightness(var(--lit));
}

@media (prefers-reduced-motion: no-preference) {
  .swatch {
    transition: border-color 0.12s;
  }
}
</style>
