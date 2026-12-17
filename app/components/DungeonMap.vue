<script setup lang="ts">
// The map of one dungeon level. It is the world map (FELUCCA), held to the level's rectangle,
// so the coordinates under the mouse are real game coordinates. Dungeons are drawn one pixel
// per tile there, so the image is shown with sharp pixels when zoomed in.
import 'leaflet/dist/leaflet.css'
import type * as Leaflet from 'leaflet'
import { joinURL } from 'ufo'

const props = defineProps<{
  bounds: DungeonBounds
  points?: { name: string, x: number, y: number }[]
  /** For the image's alt text. */
  label: string
}>()

const { app } = useRuntimeConfig()
const mapEl = useTemplateRef<HTMLElement>('mapEl')
const cursor = ref<{ x: number, y: number } | null>(null)
const canHover = ref(false)

let L: typeof Leaflet
let map: Leaflet.Map | undefined
let pointLayer: Leaflet.LayerGroup | undefined
let mask: Leaflet.Polygon | undefined
let resizeObserver: ResizeObserver | undefined

// y grows downwards in the game and the image alike, so it maps straight onto latitude.
const toLatLng = (x: number, y: number): Leaflet.LatLngTuple => [y, x]
const levelBounds = () => {
  const b = props.bounds
  return L.latLngBounds(toLatLng(b.x, b.y), toLatLng(b.x + b.width, b.y + b.height))
}

// The world map packs dungeon levels side by side, so everything outside this level is darkened.
function drawMask() {
  if (!map) return
  mask?.remove()
  const { width, height } = FELUCCA
  const b = props.bounds
  const outer: Leaflet.LatLngTuple[] = [toLatLng(-500, -500), toLatLng(width + 500, -500), toLatLng(width + 500, height + 500), toLatLng(-500, height + 500)]
  const inner: Leaflet.LatLngTuple[] = [toLatLng(b.x, b.y), toLatLng(b.x + b.width, b.y), toLatLng(b.x + b.width, b.y + b.height), toLatLng(b.x, b.y + b.height)]
  mask = L.polygon([outer, inner], { stroke: false, fillColor: '#000', fillOpacity: 0.82, interactive: false }).addTo(map)
}

function fit() {
  if (!map) return
  drawMask()
  const bounds = levelBounds()
  map.setMaxBounds(undefined as unknown as Leaflet.LatLngBounds)
  map.setMinZoom(-6)
  map.fitBounds(bounds, { padding: [12, 12], animate: false })
  // Let the reader zoom out a little past the level, but not off into the rest of the map.
  map.setMinZoom(map.getZoom() - 0.5)
  map.setMaxBounds(bounds.pad(0.15))
}

function drawPoints() {
  if (!map) return
  pointLayer?.remove()
  pointLayer = L.layerGroup((props.points ?? []).map(p =>
    L.circleMarker(toLatLng(p.x + 0.5, p.y + 0.5), {
      radius: 7,
      color: '#fff',
      weight: 2,
      fillColor: '#d97706',
      fillOpacity: 0.95,
    }).bindTooltip(`${p.name} · ${p.x}, ${p.y}`, { direction: 'top', offset: [0, -6] }),
  )).addTo(map)
}

onMounted(async () => {
  canHover.value = window.matchMedia('(hover: hover) and (pointer: fine)').matches
  const mod = await import('leaflet')
  L = (mod as unknown as { default?: typeof Leaflet }).default ?? mod
  if (!mapEl.value) return

  map = L.map(mapEl.value, {
    crs: L.extend({}, L.CRS.Simple, { transformation: new L.Transformation(1, 0, 1, 0) }),
    zoomSnap: 0.25,
    zoomDelta: 0.5,
    wheelPxPerZoomLevel: 120,
    maxZoom: 4,
    maxBoundsViscosity: 1,
    attributionControl: false,
    zoomControl: false,
    // The page scrolls past the map; the wheel only zooms once the map has been clicked.
    scrollWheelZoom: false,
  })
  L.control.zoom({ position: 'topright' }).addTo(map)
  const { width, height, image, name } = FELUCCA
  L.imageOverlay(joinURL(app.baseURL, image), [[0, 0], [height, width]], { alt: `Map of ${name}` }).addTo(map)
  map.on('click', () => map?.scrollWheelZoom.enable())
  map.on('mouseout', () => {
    cursor.value = null
    map?.scrollWheelZoom.disable()
  })
  map.on('mousemove', (e) => {
    cursor.value = { x: toTile(e.latlng.lng), y: toTile(e.latlng.lat) }
  })
  fit()
  drawPoints()

  // The map is drawn before the page has its final width (and the tabs switch it in and out).
  resizeObserver = new ResizeObserver(() => {
    map?.invalidateSize()
    fit()
  })
  resizeObserver.observe(mapEl.value)
})

watch(() => props.bounds, fit, { deep: true })
watch(() => props.points, drawPoints, { deep: true })

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  map?.remove()
  map = undefined
})
</script>

<template>
  <div class="relative isolate overflow-hidden rounded-lg border border-default bg-black">
    <div
      ref="mapEl"
      class="map-pixelated size-full"
      style="background: #000"
      role="img"
      :aria-label="`Map of ${label}`"
    />
    <div
      v-if="canHover && cursor"
      class="pointer-events-none absolute bottom-2 left-2 z-[1000] rounded bg-default/85 px-2 py-1 font-mono text-xs text-highlighted shadow"
    >
      {{ cursor.x }}, {{ cursor.y }}
    </div>
  </div>
</template>
