<script setup lang="ts">
// The interactive map. Markers come from content/map/felucca.json and popup pages from
// content/map/*.md; content/map.md gives the page its sidebar entry and title.
definePageMeta({ layout: 'full-width' })

const facet = FELUCCA
const route = useRoute()

const { data } = await useAsyncData('map-felucca', async () => {
  const [page, markerFile, notes] = await Promise.all([
    queryCollection('content').path('/map').first(),
    queryCollection('mapMarkers').where('facet', '=', facet.name).first(),
    queryCollection('mapNotes').all(),
  ])
  return {
    title: page?.title ?? 'Map',
    description: page?.description ?? '',
    markers: (markerFile?.markers ?? []) as MapMarker[],
    notes: Object.fromEntries(notes.map(note => [note.path, note])),
  }
})

const markers = computed(() => data.value?.markers ?? [])
const notes = computed(() => data.value?.notes ?? {})

// Point out markers whose popup page is missing, in the dev server and build output.
if (import.meta.server) {
  for (const m of markers.value) {
    if (m.content && !notes.value[mapNotePath(m.content)]) {
      console.warn(`[map] "${m.name}" has content "${m.content}", but content${mapNotePath(m.content)}.md does not exist.`)
    }
  }
}

// Filters: every marker type, in the order they first appear in the file.
const types = computed(() => {
  const counts = new Map<string, number>()
  for (const m of markers.value) counts.set(m.type, (counts.get(m.type) ?? 0) + 1)
  return [...counts].map(([type, count]) => ({ label: `${markerTypeLabel(type)} (${count})`, value: type }))
})
const shownTypes = ref<string[]>(types.value.map(t => t.value))
const hiddenTypes = computed(() => types.value.map(t => t.value).filter(t => !shownTypes.value.includes(t)))

// Search
const mapView = useTemplateRef('mapView')
const searchItems = computed(() => markers.value.map(marker => ({
  label: marker.name,
  description: marker.note ?? markerTypeLabel(marker.type),
  marker,
})))
const selected = ref<(typeof searchItems.value)[number]>()
watch(selected, (item) => {
  if (!item) return
  if (!shownTypes.value.includes(item.marker.type)) shownTypes.value = [...shownTypes.value, item.marker.type]
  mapView.value?.focusMarker(item.marker)
})

// A shared link (/map?x=2714&y=2236) starts at that spot.
const start = computed(() => {
  const { x, y, z } = route.query
  const nx = Number(x)
  const ny = Number(y)
  if (!x || !y || !Number.isFinite(nx) || !Number.isFinite(ny)) return null
  const nz = Number(z)
  return { x: toTile(nx), y: toTile(ny), zoom: z && Number.isFinite(nz) ? nz : undefined }
})

useSeoMeta({
  title: () => data.value?.title ?? 'Map',
  description: () => data.value?.description,
})
</script>

<template>
  <div class="flex h-[calc(100dvh-var(--ui-header-height))] min-h-112 flex-col">
    <UContainer class="flex w-full flex-wrap items-center gap-x-6 gap-y-3 py-3">
      <div class="mr-auto">
        <h1 class="text-xl font-bold text-highlighted">
          {{ data?.title }}
        </h1>
        <p class="text-sm text-muted">
          {{ data?.description }}
        </p>
      </div>

      <UCheckboxGroup
        v-model="shownTypes"
        :items="types"
        orientation="horizontal"
        legend="Show"
        :ui="{ legend: 'sr-only' }"
      />

      <UInputMenu
        v-model="selected"
        :items="searchItems"
        placeholder="Find a place…"
        icon="i-lucide-search"
        class="w-full sm:w-64"
      />
    </UContainer>

    <InteractiveMap
      ref="mapView"
      class="min-h-0 flex-1 border-y border-default"
      :facet="facet"
      :markers="markers"
      :notes="notes"
      :hidden-types="hiddenTypes"
      :start="start"
    />
  </div>
</template>
