<script setup lang="ts">
import 'leaflet/dist/leaflet.css'
import type * as Leaflet from 'leaflet'
import type { MapNotesCollectionItem } from '@nuxt/content'
import { joinURL } from 'ufo'
import MapPopupImg from './MapPopupImg.vue'

const props = withDefaults(defineProps<{
  facet: MapFacet
  markers: MapMarker[]
  /** Popup pages, by path (see mapNotePath). */
  notes: Record<string, MapNotesCollectionItem>
  hiddenTypes: string[]
  /** Where to start, from a shared link: opens the marker there, or the spot itself. */
  start?: { x: number, y: number, zoom?: number, name?: string } | null
  /** Pixels on the left covered by the floating panel, kept clear when fitting and panning. */
  coveredLeft?: number
}>(), { start: null, coveredLeft: 0 })

type Target = { kind: 'marker', marker: MapMarker } | { kind: 'spot', x: number, y: number }

const NAME_MAX = 60

const mapEl = useTemplateRef<HTMLElement>('mapEl')
const popupEl = useTemplateRef<HTMLElement>('popupEl')
const active = shallowRef<Target | null>(null)
// The name typed for a spot, which goes into its link.
const spotName = ref('')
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
let sharedPin: Leaflet.Marker | undefined
const groups = new Map<string, Leaflet.LayerGroup>()
const icons = new Map<string, Leaflet.Icon>()

// The game's y grows downwards, like the image's, so map y straight onto Leaflet's latitude.
const toLatLng = (x: number, y: number): Leaflet.LatLngTuple => [y, x]
// Markers and spots sit in the middle of their tile.
const tileLatLng = (x: number, y: number) => toLatLng(x + 0.5, y + 0.5)
const markerLatLng = (m: MapMarker) => tileLatLng(m.x, m.y)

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
    const s = MARKER_ICON_SIZE * (MARKER_TYPE_STYLE[type]?.scale ?? 1)
    icon = L.icon({
      iconUrl: asset(markerIcon(type)),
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
  popup.options.autoPanPaddingTopLeft = [props.coveredLeft + 16, 24]
  popup.setLatLng(latlng)
  if (!map.hasLayer(popup)) popup.openOn(map)
  nextTick(() => popup.update())
}

function openMarker(marker: MapMarker, how: 'hover' | 'click') {
  open({ kind: 'marker', marker }, markerLatLng(marker), how)
}

function openSpot(x: number, y: number, name = '') {
  spotName.value = name.slice(0, NAME_MAX)
  open({ kind: 'spot', x, y }, tileLatLng(x, y), 'click')
}

/** Centre the map on a marker (in the part not covered by the panel) and open its popup. */
function focusMarker(marker: MapMarker) {
  if (!map) return
  map.closePopup(popup)
  const z = Math.max(map.getZoom(), 0.5)
  const centre = map.unproject(map.project(markerLatLng(marker), z).subtract([props.coveredLeft / 2, 0]), z)
  map.once('moveend', () => openMarker(marker, 'click'))
  map.flyTo(centre, z, { duration: 0.6 })
}
defineExpose({ focusMarker })

function shareLink() {
  const t = activeTile.value
  if (!t) return ''
  const name = active.value?.kind === 'spot' ? spotName.value.trim() : ''
  const query = { x: t.x, y: t.y, ...(name ? { name } : {}) }
  return new URL(router.resolve({ path: '/map', query }).href, window.location.origin).href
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

/** A pin for a spot someone shared, so it can still be found after its popup is closed. */
function showSharedPin(x: number, y: number, name: string) {
  sharedPin?.remove()
  sharedPin = L.marker(tileLatLng(x, y), {
    icon: L.divIcon({ className: 'map-shared-pin', html: '<span></span>', iconSize: [22, 22], iconAnchor: [11, 11], popupAnchor: [0, -11] }),
    alt: name || 'Shared location',
    zIndexOffset: 1000,
  })
  sharedPin.on('click', () => openSpot(x, y, name))
  if (name) sharedPin.bindTooltip(name, { direction: 'top', offset: [0, -10] })
  sharedPin.addTo(map!)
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
      // Leaflet stacks markers by their height on screen, which can differ by tens of
      // thousands of pixels when zoomed in, so "on top" needs a large lift.
      zIndexOffset: MARKER_TYPE_STYLE[marker.type]?.onTop ? 1_000_000 : 0,
    })
    layer.on('mouseover', () => canHover.value && openMarker(marker, 'hover'))
    layer.on('mouseout', () => canHover.value && scheduleClose())
    layer.on('click', () => openMarker(marker, 'click'))
    group.addLayer(layer)
  }
  syncLayers()
}

let resizeObserver: ResizeObserver | undefined

onMounted(async () => {
  canHover.value = window.matchMedia('(hover: hover) and (pointer: fine)').matches
  const mod = await import('leaflet')
  L = (mod as unknown as { default?: typeof Leaflet }).default ?? mod
  // Let the page settle first (it measures the screen when mounted, which sets coveredLeft).
  await nextTick()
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
    // Added below on the right, away from the panel.
    zoomControl: false,
  })
  L.control.zoom({ position: 'topright' }).addTo(map)
  L.imageOverlay(asset(props.facet.image), bounds, { alt: `Map of ${props.facet.name}` }).addTo(map)
  map.fitBounds(bounds, { paddingTopLeft: [props.coveredLeft, 0] })
  map.setMinZoom(map.getZoom() - 0.5)

  zoom.value = map.getZoom()
  map.on('zoomend', () => (zoom.value = map!.getZoom()))
  map.on('mousemove', (e) => {
    const { lat, lng } = e.latlng
    cursor.value = lng >= 0 && lat >= 0 && lng < width && lat < height ? { x: toTile(lng), y: toTile(lat) } : null
  })
  map.on('mouseout', () => (cursor.value = null))

  popup = L.popup({ className: 'map-popup', maxWidth: 306, minWidth: 238, autoPanPadding: [24, 24] })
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

  // Clicking an empty spot opens a popup for it, to name it and copy a link. A click that only
  // closes an open popup does just that.
  let hadPopup = false
  map.on('preclick', () => (hadPopup = map!.hasLayer(popup)))
  map.on('click', (e) => {
    if (hadPopup) return
    const { lat, lng } = e.latlng
    if (lng < 0 || lat < 0 || lng >= width || lat >= height) return
    openSpot(toTile(lng), toTile(lat))
  })

  buildMarkers()

  const start = props.start
  if (start) {
    const z = start.zoom ?? 1
    const centre = map.unproject(map.project(tileLatLng(start.x, start.y), z).subtract([props.coveredLeft / 2, 0]), z)
    map.setView(centre, z, { animate: false })
    const near = markerNear(props.markers, start.x, start.y)
    // A named link is someone's own spot; an unnamed one next to a marker means the marker.
    if (near && !start.name) {
      openMarker(near, 'click')
    }
    else {
      showSharedPin(start.x, start.y, start.name ?? '')
      openSpot(start.x, start.y, start.name)
    }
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
  <!-- Positioned and sized by the page (e.g. "absolute inset-0"); a "relative" here would override that. -->
  <div
    class="isolate"
    :class="{ 'map-pixelated': zoom >= 1 }"
  >
    <div
      ref="mapEl"
      class="size-full"
      :style="{ background: facet.background }"
    />

    <div
      v-if="canHover && cursor"
      class="pointer-events-none absolute right-2 bottom-2 z-[1000] rounded bg-default/85 px-2 py-1 font-mono text-xs text-highlighted shadow"
    >
      {{ cursor.x }}, {{ cursor.y }}
    </div>

    <!-- Popup contents. Leaflet moves this element into its popup; Vue keeps updating it there. -->
    <div class="hidden">
      <div ref="popupEl">
        <template v-if="active">
          <template v-if="activeMarker">
            <!-- Padded on both sides to stay clear of the close button and stay centred. -->
            <p class="px-4 text-center font-semibold text-highlighted">
              {{ activeMarker.name }}
            </p>
            <p
              v-if="activeMarker.note"
              class="text-xs text-muted"
            >
              {{ activeMarker.note }}
            </p>

            <ContentRenderer
              v-if="activeNote"
              :value="activeNote"
              :components="{ img: MapPopupImg }"
              class="map-popup-content mt-2"
            />
          </template>

          <!-- A spot: its name can be typed in, and goes into the copied link. -->
          <div
            v-else
            class="pr-4"
          >
            <!-- A plain text field: no box or focus ring, just the cursor. The placeholder
                 clears while typing so it doesn't have to be deleted first. -->
            <label class="flex cursor-text items-center gap-1.5">
              <input
                v-model="spotName"
                type="text"
                placeholder="Map location"
                aria-label="Name this location"
                :maxlength="NAME_MAX"
                class="min-w-0 flex-1 bg-transparent font-semibold text-highlighted outline-none placeholder:text-highlighted focus:placeholder:text-transparent"
                @keydown.enter="copy(shareLink(), 'Link copied')"
              >
              <UIcon
                name="i-lucide-pencil"
                class="size-3.5 shrink-0 text-muted"
              />
            </label>
          </div>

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
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
