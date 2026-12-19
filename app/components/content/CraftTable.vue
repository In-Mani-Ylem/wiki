<script setup lang="ts">
// Everything a crafting skill can make, in one table, with a colour picker (metals, woods) that
// recolours every item that takes its material's colour. Used in a skill's page as
// ::craft-table{set="tinkering"}.
// The items are in content/data/crafting/<set>.json. The pictures are the plain art
// (public/images/items/<set>/<item name>.png, found by its item ID or tiles in item-art.json), coloured in the browser the way the client does it, from
// the hue tables in app/data/item-art.json; `npm run uo -- crafting` makes both.
// The picked colour, category and sort are kept in the address (?metal=, ?wood=: the picker's
// name, ?category= and ?sort=), so a view can be linked to. A page with two tables gives the second
// a prefix, as ::craft-table{set="masonry" prefix="masonry"}, so its keys (?masonry-sort=) are its own.

import { joinURL } from 'ufo'
import itemArt from '~/data/item-art.json'

const props = defineProps<{ set: string, prefix?: string }>()

interface ArtInfo { file: string, w: number, h: number, partial?: boolean }
const ART = itemArt.art as Record<string, ArtInfo>
const HUES = itemArt.hues as Record<string, number[][]>

const { data } = await useAsyncData(`craft-${props.set}`, () =>
  queryCollection('crafting').where('stem', '=', `data/crafting/${props.set}`).first(),
)

const items = computed(() => data.value?.items ?? [])
const colors = computed(() => data.value?.colors ?? [])
const craft = computed(() => data.value?.craft ?? 'skill')
// What the picker is called, such as Metal; lower case in sentences ("the metal's colour").
const picker = computed(() => data.value?.picker ?? 'Colour')
const categories = computed(() => [...new Set(items.value.map(i => i.category))])
// A table with one category (glassblowing) has nothing to filter by, so it gets no category
// buttons or column; with no picker either, it gets no side panel at all.
const filterable = computed(() => categories.value.length > 1)
const panel = computed(() => colors.value.length > 0 || filterable.value)

// ── Picked colour and category, kept in the address ─────────────────
const route = useRoute()
const router = useRouter()
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-')
const keyName = (key: string) => (props.prefix ? `${props.prefix}-${key}` : key)
const query = (key: string) => {
  const v = route.query[keyName(key)]
  return typeof v === 'string' ? v : ''
}

const colorKey = computed(() => slug(picker.value))
const color = computed(() => colors.value.find(c => slug(c.name) === query(colorKey.value)) ?? colors.value[0])
const category = computed(() => categories.value.find(c => slug(c) === query('category')) ?? null)

function setQuery(key: string, value: string | null) {
  router.replace({ query: { ...route.query, [keyName(key)]: value || undefined }, hash: route.hash })
}
const pickColor = (name: string) => setQuery(colorKey.value, name === colors.value[0]?.name ? null : slug(name))
const pickCategory = (name: string | null) => setQuery('category', name && slug(name))

// The name an item's picture is saved under (pieceKey in scripts/uo/crafting.ts).
const keyOf = (item: { art?: number, parts?: number[][] }) =>
  item.parts ? item.parts.map(p => p.join('.')).join('_') : item.art === undefined ? undefined : String(item.art)
const artOf = (item: { art?: number, parts?: number[][] }) => {
  const key = keyOf(item)
  return key === undefined ? undefined : ART[key]
}

// ── Sorting by item name or skill ───────────────────────────────────
// ?sort=name or ?sort=skill, with a leading - for the reverse; none keeps the craft menu's order.
type SortKey = 'name' | 'skill'
const sort = computed(() => {
  const m = query('sort').match(/^(-?)(name|skill)$/)
  return m ? { key: m[2] as SortKey, desc: m[1] === '-' } : null
})
// Each click goes from the menu's order to A–Z (lowest first), Z–A (highest first), and back.
function sortBy(key: SortKey) {
  const s = sort.value
  setQuery('sort', s?.key !== key ? key : s.desc ? null : `-${key}`)
}
const ariaSort = (key: SortKey) => (sort.value?.key !== key ? 'none' : sort.value.desc ? 'descending' : 'ascending')
const sortIcon = (key: SortKey) => (sort.value?.key !== key ? 'i-lucide-arrow-up-down' : sort.value.desc ? 'i-lucide-arrow-down' : 'i-lucide-arrow-up')

// A skill as a number to sort by: below 0 counts as 0, text such as "80?" as its number, and
// unknown ("?") as undefined, which always sorts last.
function skillValue(s: number | string): number | undefined {
  const n = typeof s === 'number' ? s : Number.parseFloat(s)
  return Number.isNaN(n) ? undefined : Math.max(0, n)
}

const shown = computed(() => {
  const list = items.value.filter(i => !category.value || i.category === category.value)
  const s = sort.value
  if (!s) return list
  const dir = s.desc ? -1 : 1
  // toSorted is stable, so items that tie keep the menu's order.
  return list.toSorted((a, b) => {
    if (s.key === 'name') return dir * a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true })
    const x = skillValue(a.skill), y = skillValue(b.skill)
    if (x === undefined || y === undefined) return (x === undefined ? 1 : 0) - (y === undefined ? 1 : 0)
    return dir * (x - y)
  })
})
const coloured = computed(() => shown.value.filter(i => i.colored).length)

// A material's swatch: its hue at brightness 21, as the wood viewer shows woods.
function swatch(hue: number) {
  const c = HUES[hue]?.[21]
  return c ? `rgb(${c[0]}, ${c[1]}, ${c[2]})` : 'rgb(150, 150, 150)'
}

// Pictures are drawn at 1.5 times the art's size, smaller for tall or wide pieces.
const size = (a: ArtInfo) => {
  const scale = Math.min(1.5, 120 / a.h, 160 / a.w)
  return { width: `${Math.round(a.w * scale)}px`, height: `${Math.round(a.h * scale)}px` }
}

// ── Drawing ─────────────────────────────────────────────────────────
const { app } = useRuntimeConfig()
const base = new Map<string, ImageData>()
const drawn = new Map<string, ImageData>()
const loaded = ref(false)
const failed = ref(false)

async function loadArt() {
  // Only pictures the export has made: an item added since has none until it is run again.
  const keys = [...new Set(items.value.map(keyOf).filter((k): k is string => k !== undefined && !!ART[k]))]
  await Promise.all(keys.map(id => new Promise<void>((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const ctx = c.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      base.set(id, ctx.getImageData(0, 0, img.width, img.height))
      resolve()
    }
    img.onerror = () => reject(new Error(`Missing art ${id}`))
    img.src = joinURL(app.baseURL, 'images/items', `${ART[id]!.file}.png`)
  })))
}

// The art in a hue, as the client draws it: each pixel's red channel (0–31) picks a colour
// from the hue. Partial-hue art only colours its grey pixels.
function inHue(id: string, hue: number): ImageData {
  const key = `${id}:${hue}`
  const cached = drawn.get(key)
  if (cached) return cached
  const src = base.get(id)!
  const table = HUES[hue]
  if (!hue || !table) return src
  const partial = !!ART[id]?.partial
  const out = new ImageData(src.width, src.height)
  const s = src.data, o = out.data
  for (let i = 0; i < s.length; i += 4) {
    if (!s[i + 3]) continue
    let r = s[i]!, g = s[i + 1]!, b = s[i + 2]!
    const r5 = Math.round(r * 31 / 255), g5 = Math.round(g * 31 / 255), b5 = Math.round(b * 31 / 255)
    if (!partial || (r5 === g5 && g5 === b5)) [r, g, b] = table[r5] as [number, number, number]
    o[i] = r
    o[i + 1] = g
    o[i + 2] = b
    o[i + 3] = 255
  }
  drawn.set(key, out)
  return out
}

const canvases = new Map<number, HTMLCanvasElement>()
const keep = (index: number) => (el: unknown) => {
  if (el) canvases.set(index, el as HTMLCanvasElement)
  else canvases.delete(index)
}

function paint() {
  if (!loaded.value) return
  const hue = color.value?.hue ?? 0
  for (const [index, c] of canvases) {
    const item = items.value[index]
    const key = item && keyOf(item)
    if (key === undefined || !base.has(key)) continue
    // A coloured item in the picked colour; anything else in its own hue, if it has one.
    c.getContext('2d')!.putImageData(inHue(key, item!.colored ? hue : (item!.hue ?? 0)), 0, 0)
  }
}
// Redraws when the colour changes, the art arrives, or the filter brings rows back.
watch([color, shown, loaded], () => nextTick(paint), { flush: 'post' })

onMounted(async () => {
  try {
    await loadArt()
    loaded.value = true
  }
  catch {
    failed.value = true
  }
})

const skillText = (s: number | string) => (typeof s === 'number' ? String(Math.max(0, s)) : s)

// The line under the picker: the skill the picked material needs, when it is known.
const colorSkill = computed(() => {
  const c = color.value
  if (c?.skill === undefined) return ''
  if (typeof c.skill === 'number' && c.skill <= 0) return `${c.name} needs no extra skill.`
  return `Working ${c.name.toLowerCase()} needs ${skillText(c.skill)} ${craft.value}.`
})
</script>

<template>
  <div
    v-if="data"
    class="craft-table not-prose @container"
    :style="{ '--lit': itemArt.lit }"
  >
    <div
      class="grid items-start gap-4"
      :class="{ '@3xl:grid-cols-[minmax(0,1fr)_14rem]': panel }"
    >
      <!-- The picker. Beside the table on wide pages, above it on narrow ones; it stays in view. -->
      <aside
        v-if="panel"
        class="sticky top-[calc(var(--ui-header-height)+0.5rem)] z-10 grid gap-3 rounded-md border border-default bg-default/95 p-3 backdrop-blur @3xl:order-2 @3xl:gap-4"
        :aria-label="`${picker} and category`"
      >
        <div
          v-if="colors.length"
          class="grid gap-1.5"
        >
          <span class="eyebrow">{{ picker }}</span>
          <!-- Narrow: a row of swatches. Wide: a list with names and the skill each needs. -->
          <div class="flex flex-wrap gap-1 @3xl:hidden">
            <button
              v-for="c in colors"
              :key="c.name"
              type="button"
              class="swatch"
              :style="{ background: swatch(c.hue) }"
              :title="c.name"
              :aria-label="c.name"
              :aria-pressed="color?.name === c.name"
              @click="pickColor(c.name)"
            />
          </div>
          <div class="hidden gap-0.5 @3xl:grid">
            <button
              v-for="c in colors"
              :key="c.name"
              type="button"
              class="color-row"
              :aria-pressed="color?.name === c.name"
              @click="pickColor(c.name)"
            >
              <span
                class="dot"
                :style="{ background: swatch(c.hue) }"
              />
              <span class="truncate">{{ c.name }}</span>
              <span class="font-mono text-xs text-muted tabular-nums">{{ c.skill }}</span>
            </button>
          </div>
          <p
            v-if="colorSkill"
            class="text-xs text-muted"
          >
            {{ colorSkill }}
          </p>
        </div>

        <div
          v-if="filterable"
          class="grid gap-1.5"
        >
          <span class="eyebrow">Category</span>
          <div class="flex flex-wrap gap-1">
            <UButton
              label="All"
              size="xs"
              :color="category ? 'neutral' : 'primary'"
              :variant="category ? 'outline' : 'soft'"
              :aria-pressed="!category"
              @click="pickCategory(null)"
            />
            <UButton
              v-for="c in categories"
              :key="c"
              :label="c"
              size="xs"
              :color="category === c ? 'primary' : 'neutral'"
              :variant="category === c ? 'soft' : 'outline'"
              :aria-pressed="category === c"
              @click="pickCategory(category === c ? null : c)"
            />
          </div>
        </div>

        <p class="text-xs text-muted">
          {{ shown.length }} items<template v-if="colors.length">
            · {{ coloured }} take the {{ picker.toLowerCase() }}'s colour
          </template>
          <template v-if="failed">
            · the pictures did not load; reload the page to try again.
          </template>
        </p>
      </aside>

      <div class="min-w-0 overflow-x-auto rounded-md border border-default @3xl:order-1">
        <table class="w-full border-collapse text-sm">
          <thead class="bg-elevated/60 text-left">
            <tr>
              <th class="w-px px-2 py-2">
                <span class="sr-only">Picture</span>
              </th>
              <th
                class="px-2 py-2 font-semibold"
                :aria-sort="ariaSort('name')"
              >
                <button
                  type="button"
                  class="sort-button"
                  @click="sortBy('name')"
                >
                  Item
                  <UIcon
                    :name="sortIcon('name')"
                    class="size-3.5 shrink-0"
                    :class="sort?.key === 'name' ? 'text-primary' : 'text-dimmed'"
                  />
                </button>
              </th>
              <th
                v-if="filterable"
                class="px-2 py-2 font-semibold"
              >
                Category
              </th>
              <th
                class="px-2 py-2 text-center font-semibold"
                :title="`Lowest ${craft} that can make it, and any other skill it needs as well`"
                :aria-sort="ariaSort('skill')"
              >
                <button
                  type="button"
                  class="sort-button mx-auto"
                  @click="sortBy('skill')"
                >
                  Skill
                  <UIcon
                    :name="sortIcon('skill')"
                    class="size-3.5 shrink-0"
                    :class="sort?.key === 'skill' ? 'text-primary' : 'text-dimmed'"
                  />
                </button>
              </th>
              <th class="px-2 py-2 font-semibold">
                Materials
              </th>
              <th class="px-2 py-2 font-semibold">
                Notes
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="item in shown"
              :key="items.indexOf(item)"
              class="border-t border-default align-middle"
            >
              <td class="px-2 py-1.5 text-center">
                <canvas
                  v-if="artOf(item)"
                  :ref="keep(items.indexOf(item))"
                  :width="artOf(item)!.w"
                  :height="artOf(item)!.h"
                  :style="size(artOf(item)!)"
                  class="pixel mx-auto block max-w-none"
                  role="img"
                  :aria-label="item.colored && color?.hue ? `${item.name} in ${color.name.toLowerCase()}` : item.name"
                />
              </td>
              <td class="px-2 py-1.5 font-medium text-highlighted">
                {{ item.name }}
              </td>
              <td
                v-if="filterable"
                class="px-2 py-1.5 text-muted"
              >
                {{ item.category }}
              </td>
              <td class="px-2 py-1.5 text-center tabular-nums">
                {{ skillText(item.skill) }}
                <span
                  v-for="(min, name) in item.requires"
                  :key="name"
                  class="block whitespace-nowrap text-xs text-muted"
                >
                  + {{ skillText(min) }} {{ name }}
                </span>
              </td>
              <td class="px-2 py-1.5">
                {{ item.materials }}
              </td>
              <td class="px-2 py-1.5 text-muted">
                <ul
                  v-if="Array.isArray(item.notes)"
                  class="list-disc space-y-0.5 pl-4"
                >
                  <li
                    v-for="(note, k) in item.notes"
                    :key="k"
                  >
                    {{ note }}
                  </li>
                </ul>
                <template v-else>
                  {{ item.notes }}
                </template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p
        v-if="!panel && failed"
        class="text-xs text-muted"
      >
        The pictures did not load; reload the page to try again.
      </p>
    </div>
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
  width: 1.6rem;
  height: 1.6rem;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 4px;
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.45);
  cursor: pointer;
}
.swatch[aria-pressed='true'] {
  border-color: var(--ui-primary);
}

.color-row {
  display: grid;
  grid-template-columns: 0.9rem 1fr auto;
  align-items: center;
  gap: 0.5rem;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-size: 0.875rem;
  text-align: left;
  cursor: pointer;
}
.color-row:hover {
  background: var(--ui-bg-elevated);
}
.color-row[aria-pressed='true'] {
  background: color-mix(in oklab, var(--ui-primary) 14%, transparent);
  font-weight: 600;
}

.dot {
  width: 0.9rem;
  height: 0.9rem;
  border-radius: 3px;
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.5);
}

.sort-button {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-weight: inherit;
  cursor: pointer;
}
.sort-button:hover {
  color: var(--ui-text-highlighted);
}

.swatch:focus-visible,
.color-row:focus-visible,
.sort-button:focus-visible {
  outline: 2px solid var(--ui-primary);
  outline-offset: 2px;
}

/* Drawn as lit in game: at full light the client draws every pixel brighter than the art files. */
.craft-table canvas,
.craft-table .swatch,
.craft-table .dot {
  filter: brightness(var(--lit));
}
</style>
