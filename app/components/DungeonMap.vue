<script setup lang="ts">
// The map of one dungeon level. It is the world map (FELUCCA), held to the level's rectangle,
// so the coordinates under the mouse are real game coordinates. Dungeons are drawn one pixel
// per tile there, so the image is shown with sharp pixels when zoomed in.
import 'leaflet/dist/leaflet.css'
import type * as Leaflet from 'leaflet'
import { joinURL } from 'ufo'

const props = defineProps<{
  bounds: DungeonBounds
  /** Parts of `bounds` that belong to another level: darkened like the rest of the world. */
  hide?: DungeonBounds[]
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
let mask: Leaflet.LayerGroup | undefined
let resizeObserver: ResizeObserver | undefined

// y grows downwards in the game and the image alike, so it maps straight onto latitude.
const toLatLng = (x: number, y: number): Leaflet.LatLngTuple => [y, x]
const levelBounds = () => {
  const b = props.bounds
  return L.latLngBounds(toLatLng(b.x, b.y), toLatLng(b.x + b.width, b.y + b.height))
}

// The world map packs dungeon levels side by side, so everything outside this level is darkened,
// and so are the parts of its rectangle that belong to another level (`hide`).
function drawMask() {
  if (!map) return
  mask?.remove()
  const { width, height } = FELUCCA
  const b = props.bounds
  const outer: Leaflet.LatLngTuple[] = [toLatLng(-500, -500), toLatLng(width + 500, -500), toLatLng(width + 500, height + 500), toLatLng(-500, height + 500)]
  const inner: Leaflet.LatLngTuple[] = [toLatLng(b.x, b.y), toLatLng(b.x + b.width, b.y), toLatLng(b.x + b.width, b.y + b.height), toLatLng(b.x, b.y + b.height)]
  const style = { stroke: false, fillColor: '#000', fillOpacity: 0.82, interactive: false }
  mask = L.layerGroup([
    L.polygon([outer, inner], style),
    ...(props.hide ?? []).map(h => L.rectangle([toLatLng(h.x, h.y), toLatLng(h.x + h.width, h.y + h.height)], style)),
  ]).addTo(map)
}

function fit() {
  if (!map) return
  drawMask()
  map.fitBounds(levelBounds(), { padding: [12, 12], animate: false })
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

  // A fixed view of the level: no panning or zooming, only the coordinates under the mouse.
  // (The world map link is there for a closer look.)
  map = L.map(mapEl.value, {
    crs: L.extend({}, L.CRS.Simple, { transformation: new L.Transformation(1, 0, 1, 0) }),
    zoomSnap: 0,
    minZoom: -6,
    maxZoom: 6,
    attributionControl: false,
    zoomControl: false,
    dragging: false,
    scrollWheelZoom: false,
    doubleClickZoom: false,
    touchZoom: false,
    boxZoom: false,
    keyboard: false,
  })
  const { width, height, image, name } = FELUCCA
  L.imageOverlay(joinURL(app.baseURL, image), [[0, 0], [height, width]], { alt: `Map of ${name}` }).addTo(map)
  map.on('mouseout', () => (cursor.value = null))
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

watch(() => [props.bounds, props.hide], fit, { deep: true })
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
      class="map-pixelated size-full cursor-crosshair"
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
