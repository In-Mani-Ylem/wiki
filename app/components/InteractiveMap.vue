<script setup lang="ts">
import 'leaflet/dist/leaflet.css'
import type * as Leaflet from 'leaflet'
import type { MapNotesCollectionItem } from '@nuxt/content'
import { joinURL } from 'ufo'

const props = defineProps<{
  facet: MapFacet
  markers: MapMarker[]
  /** Popup pages, by path (see mapNotePath). */
  notes: Record<string, MapNotesCollectionItem>
  hiddenTypes: string[]
  /** Where to start, from a shared link: opens the marker there, or the spot itself. */
  start?: { x: number, y: number, zoom?: number } | null
}>()

type Target = { kind: 'marker', marker: MapMarker } | { kind: 'spot', x: number, y: number }

const mapEl = useTemplateRef<HTMLElement>('mapEl')
const popupEl = useTemplateRef<HTMLElement>('popupEl')
const active = shallowRef<Target | null>(null)
const cursor = ref<{ x: number, y: number } | null>(null)
const zoom = ref(0)

const { app } = useRuntimeConfig()
const router = useRouter()
const toast = useToast()
const asset = (path: string) => joinURL(app.baseURL, path)

// Desktop mice can hover; touch screens open popups with a tap instead.
const canHover = ref(false)

let L: typeof Leaflet
let map: Leaflet.Map | undefined
let popup: Leaflet.Popup
const groups = new Map<string, Leaflet.LayerGroup>()
const icons = new Map<string, Leaflet.Icon>()
const markerLayers = new Map<MapMarker, Leaflet.Marker>()

// The game's y grows downwards, like the image's, so map y straight onto Leaflet's latitude.
const toLatLng = (x: number, y: number): Leaflet.LatLngTuple => [y, x]
// Markers sit in the middle of their tile.
const markerLatLng = (m: MapMarker) => toLatLng(m.x + 0.5, m.y + 0.5)

const activeMarker = computed(() => (active.value?.kind === 'marker' ? active.value.marker : null))
const activeNote = computed(() => {
  const content = activeMarker.value?.content
  return content ? props.notes[mapNotePath(content)] : undefined
})
const activeTile = computed(() => {
  const t = active.value
  if (!t) return null
  return t.kind === 'marker' ? { x: toTile(t.marker.x), y: toTile(t.marker.y) } : { x: t.x, y: t.y }
})

function iconFor(type: string) {
  let icon = icons.get(type)
  if (!icon) {
    const s = MARKER_ICON_SIZE
    icon = L.icon({
      iconUrl: asset(`map/icons/${MARKER_ICONS[type] ?? PLACEHOLDER_ICON}`),
      iconSize: [s, s],
      iconAnchor: [s / 2, s / 2],
      popupAnchor: [0, -s / 2],
      className: 'map-marker',
    })
    icons.set(type, icon)
  }
  return icon
}

// Hover popups close shortly after the mouse leaves the icon, unless it moves onto the popup
// (so links in it can be clicked). Clicked or tapped popups stay until closed.
let pinned = false
let closeTimer: ReturnType<typeof setTimeout> | undefined
function cancelClose() {
  clearTimeout(closeTimer)
}
function scheduleClose() {
  cancelClose()
  if (!pinned) closeTimer = setTimeout(() => map?.closePopup(popup), 250)
}

function open(target: Target, latlng: Leaflet.LatLngExpression, how: 'hover' | 'click') {
  if (!map) return
  cancelClose()
  pinned = how === 'click'
  active.value = target
  // A hover popup must not move the map, or the icon would slide away from the mouse.
  popup.options.autoPan = how === 'click'
  popup.setLatLng(latlng)
  if (!map.hasLayer(popup)) popup.openOn(map)
  nextTick(() => popup.update())
}

function openMarker(marker: MapMarker, how: 'hover' | 'click') {
  open({ kind: 'marker', marker }, markerLatLng(marker), how)
}

/** Centre the map on a marker and open its popup (used by search). */
function focusMarker(marker: MapMarker) {
  if (!map) return
  map.closePopup(popup)
  map.once('moveend', () => openMarker(marker, 'click'))
  map.flyTo(markerLatLng(marker), Math.max(map.getZoom(), 0.5), { duration: 0.6 })
}
defineExpose({ focusMarker })

function shareLink() {
  const t = activeTile.value
  if (!t) return ''
  const href = router.resolve({ path: '/map', query: { x: t.x, y: t.y } }).href
  return new URL(href, window.location.origin).href
}

async function copy(text: string, title: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.add({ title, icon: 'i-lucide-check', duration: 2000 })
  }
  catch {
    toast.add({ title: 'Could not copy', description: text, color: 'error' })
  }
}

function copyMarkerJson() {
  const t = activeTile.value
  if (!t) return
  return copy(`{"type": "", "name": "", "x": ${t.x}, "y": ${t.y}}`, 'Marker JSON copied')
}

function syncLayers() {
  if (!map) return
  for (const [type, group] of groups) {
    const show = !props.hiddenTypes.includes(type)
    if (show && !map.hasLayer(group)) group.addTo(map)
    if (!show && map.hasLayer(group)) group.remove()
  }
  if (activeMarker.value && props.hiddenTypes.includes(activeMarker.value.type)) map.closePopup(popup)
}

function buildMarkers() {
  for (const group of groups.values()) group.remove()
  groups.clear()
  markerLayers.clear()
  for (const marker of props.markers) {
    let group = groups.get(marker.type)
    if (!group) {
      group = L.layerGroup()
      groups.set(marker.type, group)
    }
    const layer = L.marker(markerLatLng(marker), {
      icon: iconFor(marker.type),
      alt: marker.name,
      riseOnHover: true,
    })
    layer.on('mouseover', () => canHover.value && openMarker(marker, 'hover'))
    layer.on('mouseout', () => canHover.value && scheduleClose())
    layer.on('click', () => openMarker(marker, 'click'))
    group.addLayer(layer)
    markerLayers.set(marker, layer)
  }
  syncLayers()
}

let resizeObserver: ResizeObserver | undefined

onMounted(async () => {
  canHover.value = window.matchMedia('(hover: hover) and (pointer: fine)').matches
  const mod = await import('leaflet')
  L = (mod as unknown as { default?: typeof Leaflet }).default ?? mod
  if (!mapEl.value || !popupEl.value) return

  const { width, height } = props.facet
  const bounds = L.latLngBounds([0, 0], [height, width])
  map = L.map(mapEl.value, {
    // Flat image coordinates, with y growing downwards like the game's.
    crs: L.extend({}, L.CRS.Simple, { transformation: new L.Transformation(1, 0, 1, 0) }),
    zoomSnap: 0.25,
    zoomDelta: 0.5,
    wheelPxPerZoomLevel: 120,
    // Negative zoom shrinks the image. Leaflet stops at 0 unless told otherwise, so allow plenty
    // until the whole map has been fitted, then stop a little past that.
    minZoom: -6,
    maxZoom: 3,
    maxBounds: bounds.pad(0.2),
    maxBoundsViscosity: 0.8,
    attributionControl: false,
  })
  L.imageOverlay(asset(props.facet.image), bounds, { alt: `Map of ${props.facet.name}` }).addTo(map)
  map.fitBounds(bounds)
  map.setMinZoom(map.getZoom() - 0.5)

  zoom.value = map.getZoom()
  map.on('zoomend', () => (zoom.value = map!.getZoom()))
  map.on('mousemove', (e) => {
    const { lat, lng } = e.latlng
    cursor.value = lng >= 0 && lat >= 0 && lng < width && lat < height ? { x: toTile(lng), y: toTile(lat) } : null
  })
  map.on('mouseout', () => (cursor.value = null))

  popup = L.popup({ className: 'map-popup', maxWidth: 360, minWidth: 280, autoPanPadding: [24, 24] })
  popup.setContent(popupEl.value)
  L.DomEvent.disableScrollPropagation(popupEl.value)
  popup.on('add', () => {
    const el = popup.getElement()
    if (el) {
      el.onmouseenter = cancelClose
      el.onmouseleave = scheduleClose
    }
  })
  popup.on('remove', () => {
    pinned = false
    cancelClose()
  })
  // Content pages can change size after they appear (images, fonts); keep the popup placed right.
  let lastHeight = 0
  resizeObserver = new ResizeObserver(([entry]) => {
    const h = entry?.contentRect.height ?? 0
    if (h && h !== lastHeight && map?.hasLayer(popup)) {
      lastHeight = h
      popup.update()
    }
  })
  resizeObserver.observe(popupEl.value)

  // Clicking an empty spot shows its coordinates (handy for adding markers). A click that only
  // closes an open popup does just that.
  let hadPopup = false
  map.on('preclick', () => (hadPopup = map!.hasLayer(popup)))
  map.on('click', (e) => {
    if (hadPopup) return
    const { lat, lng } = e.latlng
    if (lng < 0 || lat < 0 || lng >= width || lat >= height) return
    open({ kind: 'spot', x: toTile(lng), y: toTile(lat) }, e.latlng, 'click')
  })

  buildMarkers()

  const start = props.start
  if (start) {
    map.setView(toLatLng(start.x + 0.5, start.y + 0.5), start.zoom ?? 1, { animate: false })
    const near = props.markers.find(m => Math.abs(m.x - start.x) <= 2 && Math.abs(m.y - start.y) <= 2)
    if (near) openMarker(near, 'click')
    else open({ kind: 'spot', x: start.x, y: start.y }, toLatLng(start.x + 0.5, start.y + 0.5), 'click')
  }
})

watch(() => props.hiddenTypes, syncLayers, { deep: true })
watch(() => props.markers, () => map && buildMarkers())

onBeforeUnmount(() => {
  cancelClose()
  resizeObserver?.disconnect()
  map?.remove()
  map = undefined
})
</script>

<template>
  <div
    class="relative isolate"
    :class="{ 'map-pixelated': zoom >= 1 }"
  >
    <div
      ref="mapEl"
      class="size-full"
      :style="{ background: facet.background }"
    />

    <div
      v-if="canHover && cursor"
      class="pointer-events-none absolute bottom-2 left-2 z-[1000] rounded bg-default/85 px-2 py-1 font-mono text-xs text-highlighted shadow"
    >
      {{ cursor.x }}, {{ cursor.y }}
    </div>

    <!-- Popup contents. Leaflet moves this element into its popup; Vue keeps updating it there. -->
    <div class="hidden">
      <div ref="popupEl">
        <template v-if="active">
          <p class="pr-4 font-semibold text-highlighted">
            {{ activeMarker ? activeMarker.name : 'Map location' }}
          </p>
          <p
            v-if="activeMarker?.note"
            class="text-xs text-muted"
          >
            {{ activeMarker.note }}
          </p>

          <ContentRenderer
            v-if="activeNote"
            :value="activeNote"
            class="map-popup-content mt-2"
          />

          <div class="mt-2 flex flex-wrap items-center gap-x-1 border-t border-default pt-2 text-xs text-muted">
            <span class="mr-auto font-mono">{{ activeTile?.x }}, {{ activeTile?.y }}</span>
            <UButton
              size="xs"
              variant="ghost"
              color="neutral"
              icon="i-lucide-link"
              label="Copy link"
              @click="copy(shareLink(), 'Link copied')"
            />
            <UButton
              v-if="active.kind === 'spot'"
              size="xs"
              variant="ghost"
              color="neutral"
              icon="i-lucide-braces"
              label="Copy marker"
              @click="copyMarkerJson"
            />
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
