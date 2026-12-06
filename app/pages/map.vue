<script setup lang="ts">
// The interactive map. Markers come from the JSON files in content/map/data/ and popup pages from
// content/map/*.md; content/map.md gives the page its sidebar entry and title.
definePageMeta({ layout: 'full-width' })

const facet = FELUCCA
const route = useRoute()

const { data } = await useAsyncData('map-felucca', async () => {
  const [page, markerFiles, labelFiles, notes] = await Promise.all([
    queryCollection('content').path('/map').first(),
    queryCollection('mapMarkers').all(),
    queryCollection('mapLabels').all(),
    queryCollection('mapNotes').all(),
  ])
  return {
    title: page?.title ?? 'Map',
    description: page?.description ?? '',
    markers: markerFiles.flatMap(file => file.markers ?? []) as MapMarker[],
    labels: labelFiles.flatMap(file => file.labels ?? []) as MapLabel[],
    notes: Object.fromEntries(notes.map(note => [note.path, note])),
  }
})

const markers = computed(() => data.value?.markers ?? [])
const notes = computed(() => data.value?.notes ?? {})
// Place names, which appear once zoomed in (LABEL_MIN_ZOOM, app/utils/map.ts).
const labels = computed(() => data.value?.labels ?? [])

// Point out markers whose popup page is missing, in the dev server and build output.
if (import.meta.server) {
  for (const m of markers.value) {
    if (m.content && !notes.value[mapNotePath(m.content)]) {
      console.warn(`[map] "${m.name}" has content "${m.content}", but content${mapNotePath(m.content)}.md does not exist.`)
    }
  }
}

// A shared link (/map?x=2714&y=2236&name=My+house) starts at that spot.
const start = computed(() => {
  const { x, y, z, name } = route.query
  const nx = Number(x)
  const ny = Number(y)
  if (!x || !y || !Number.isFinite(nx) || !Number.isFinite(ny)) return null
  const nz = Number(z)
  return {
    x: toTile(nx),
    y: toTile(ny),
    zoom: z && Number.isFinite(nz) ? nz : undefined,
    name: typeof name === 'string' ? name.trim() : undefined,
  }
})

// Filters, nested as in MARKER_CATEGORIES (app/utils/map.ts), with a count for each.
// Every level is sorted alphabetically.
const byLabel = (a: MapFilterNode, b: MapFilterNode) => a.label.localeCompare(b.label, 'en', { sensitivity: 'base' })
const filters = computed(() => {
  const counts = new Map<string, number>()
  for (const m of markers.value) counts.set(m.type, (counts.get(m.type) ?? 0) + 1)
  const toNode = (category: MarkerCategory, id: string): MapFilterNode => {
    const children: MapFilterNode[] = [
      ...(category.groups ?? []).map(group => toNode(group, `${id}/${group.label}`)),
      ...Object.entries(category.types ?? {}).map(([value, label]) => (
        { id: `${id}/${value}`, label, count: counts.get(value) ?? 0, types: [value], children: [] }
      )),
    ].sort(byLabel)
    return {
      id,
      label: category.label,
      count: children.reduce((sum, child) => sum + child.count, 0),
      types: children.flatMap(child => child.types),
      // A category of one type (Moongates) is a single checkbox, with nothing to open.
      children: children.length > 1 || category.groups?.length ? children : [],
    }
  }
  return markerCategories(markers.value).map(category => toNode(category, category.label)).sort(byLabel)
})
const allTypes = computed(() => filters.value.flatMap(f => f.types))

// The map opens with only the main places ticked (DEFAULT_SHOWN_TYPES), or with the reader's
// own choice from their last visit, kept in this browser's local storage. A link to a marker of
// another kind ticks that kind too (once in the browser, as the built page has no link), so the
// marker it points at is there.
const shownTypes = ref<string[]>(allTypes.value.filter(t => DEFAULT_SHOWN_TYPES.includes(t)))

// Both the ticked and the unticked kinds are saved, so a kind added to the map later still
// starts as DEFAULT_SHOWN_TYPES says rather than unticked.
const FILTERS_KEY = 'imy-wiki-map-filters'

function restoreFilters() {
  try {
    const saved = JSON.parse(localStorage.getItem(FILTERS_KEY) ?? 'null')
    if (!saved || !Array.isArray(saved.shown) || !Array.isArray(saved.hidden)) return
    shownTypes.value = allTypes.value.filter(t =>
      saved.shown.includes(t) || (!saved.hidden.includes(t) && DEFAULT_SHOWN_TYPES.includes(t)))
  }
  catch {
    // Ignore: keep the defaults.
  }
}

onMounted(() => {
  restoreFilters()
  const s = start.value
  const linked = s && !s.name ? markerNear(markers.value, s.x, s.y) : undefined
  if (linked && !shownTypes.value.includes(linked.type)) shownTypes.value = [...shownTypes.value, linked.type]
})
const hiddenTypes = computed(() => allTypes.value.filter(t => !shownTypes.value.includes(t)))

watch(shownTypes, (shown) => {
  try {
    localStorage.setItem(FILTERS_KEY, JSON.stringify({ shown, hidden: hiddenTypes.value }))
  }
  catch {
    // Storage can be unavailable (private browsing); the filters still work without it.
  }
})
// Categories opened to show what is inside (NPCs, Vendors, ...).
const openFilters = ref<string[]>([])

// Search
const mapView = useTemplateRef('mapView')
const searchItems = computed(() => markers.value.map(marker => ({
  label: marker.name,
  description: marker.note ? `${markerKindLabel(marker.type)} · ${marker.note}` : markerKindLabel(marker.type),
  marker,
})))
const selected = ref<(typeof searchItems.value)[number]>()
watch(selected, (item) => {
  if (!item) return
  if (!shownTypes.value.includes(item.marker.type)) shownTypes.value = [...shownTypes.value, item.marker.type]
  // On small screens the panel covers the map, so get it out of the way.
  if (!isWide.value) panelOpen.value = false
  mapView.value?.focusMarker(item.marker)
})

// The floating panel starts open on wide screens and folded up on phones. Until the reader
// toggles it, CSS decides, so the page does not jump while loading.
const isWide = ref(true)
const panelOpen = ref<boolean | null>(null)
const panelVisible = computed(() => panelOpen.value ?? isWide.value)
const panelBodyClass = computed(() => {
  if (panelOpen.value === null) return 'hidden md:flex'
  return panelOpen.value ? 'flex' : 'hidden'
})
onMounted(() => {
  isWide.value = window.matchMedia('(min-width: 768px)').matches
})
// Panel width (w-72) plus its gap from the edge; the map keeps that strip clear when it can.
const coveredLeft = computed(() => (isWide.value && panelVisible.value ? 300 : 0))

// The map fills the screen below the header, so the page itself never scrolls: otherwise a
// scroll that reaches it (the wheel at the end of the panel's list, the space bar, a phone's
// browser bar hiding) slides the map up under the header.
useHead({ htmlAttrs: { class: 'overflow-hidden' } })

useSeoMeta({
  title: () => data.value?.title ?? 'Map',
  description: () => data.value?.description,
})
</script>

<template>
  <div class="relative h-[calc(100dvh-var(--ui-header-height))] min-h-112">
    <InteractiveMap
      ref="mapView"
      class="absolute inset-0"
      :facet="facet"
      :markers="markers"
      :notes="notes"
      :hidden-types="hiddenTypes"
      :labels="labels"
      :start="start"
      :covered-left="coveredLeft"
    />

    <section
      class="absolute top-3 left-3 z-[1000] flex max-h-[calc(100%-1.5rem)] w-[calc(100%-4.5rem)] flex-col rounded-lg border border-default bg-default/95 shadow-lg backdrop-blur sm:w-72"
      aria-labelledby="map-title"
    >
      <div class="flex items-center gap-2 py-2 pr-2 pl-3">
        <h1
          id="map-title"
          class="mr-auto text-lg font-bold text-highlighted"
        >
          {{ data?.title }}
        </h1>
        <UButton
          :icon="panelVisible ? 'i-lucide-chevron-up' : 'i-lucide-sliders-horizontal'"
          :aria-label="panelVisible ? 'Hide search and filters' : 'Show search and filters'"
          :aria-expanded="panelVisible"
          aria-controls="map-panel"
          variant="ghost"
          color="neutral"
          size="sm"
          @click="panelOpen = !panelVisible"
        />
      </div>

      <div
        id="map-panel"
        class="min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain border-t border-default p-3"
        :class="panelBodyClass"
      >
        <p class="text-sm text-muted">
          {{ data?.description }}
        </p>

        <!-- On wide screens the results open beside the panel, so they don't cover the filters. -->
        <UInputMenu
          v-model="selected"
          :items="searchItems"
          placeholder="Find a place…"
          icon="i-lucide-search"
          class="w-full"
          :content="isWide ? { side: 'right', align: 'start', sideOffset: 24 } : undefined"
          :ui="{ content: isWide ? 'w-72' : undefined }"
        />

        <div
          role="group"
          aria-labelledby="map-filters-label"
        >
          <div class="mb-1.5 flex items-center gap-1">
            <span
              id="map-filters-label"
              class="mr-auto text-xs font-medium text-muted"
            >Show</span>
            <UButton
              label="All"
              size="xs"
              variant="link"
              color="neutral"
              class="p-0"
              @click="shownTypes = [...allTypes]"
            />
            <span class="text-xs text-dimmed">·</span>
            <UButton
              label="None"
              size="xs"
              variant="link"
              color="neutral"
              class="p-0"
              @click="shownTypes = []"
            />
          </div>

          <MapFilterList
            v-model:shown="shownTypes"
            v-model:open="openFilters"
            :nodes="filters"
          />
        </div>

        <p class="text-xs text-muted">
          Hover or tap a marker for details. Click anywhere on the map to name that spot and copy a link to it.
        </p>
      </div>
    </section>
  </div>
</template>
