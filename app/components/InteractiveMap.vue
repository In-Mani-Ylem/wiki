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
  /** Place names, each shown from its own zoom level up. */
  labels?: MapLabel[]
  /** Where to start, from a shared link: opens the marker there, or the spot itself. */
  start?: { x: number, y: number, zoom?: number, name?: string } | null
  /** Pixels on the left covered by the floating panel, kept clear when fitting and panning. */
  coveredLeft?: number
}>(), { labels: () => [], start: null, coveredLeft: 0 })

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
// Only markers with a popup page get the scroll; names alone (and spots) go on the stone.
const onStone = computed(() => !activeNote.value)

// On the stone, a name or note too long for the gold panel is drawn smaller until it fits,
// down to FIT_MIN_PX (past that it ends in "…").
const FIT_MIN_PX = 10
const headEl = useTemplateRef<HTMLElement>('headEl')
const nameSize = ref<number>()
const noteSize = ref<number>()
const noteWraps = ref(false)
// A spot's name field is as wide as its text, so the pencil sits right after it.
const spotInputWidth = ref<number>()
let measurer: CanvasRenderingContext2D | null | undefined
let fitRun = 0

/**
 * The font size that makes `text` fit in `room` pixels (undefined if it fits as it is), and
 * how wide the text is at that size.
 */
function fitText(text: string, el: Element, room: number) {
  measurer ??= document.createElement('canvas').getContext('2d')
  if (!measurer) return { size: undefined, width: room }
  const style = getComputedStyle(el)
  const base = parseFloat(style.fontSize)
  measurer.font = `${style.fontStyle} ${style.fontWeight} ${base}px ${style.fontFamily}`
  const width = measurer.measureText(text).width
  if (width <= room) return { size: undefined, width, fits: true }
  const size = Math.max(FIT_MIN_PX, Math.floor((base * room / width) * 4) / 4)
  const scaled = width * size / base
  return { size, width: Math.min(room, scaled), fits: scaled <= room }
}

async function fitStoneText() {
  const run = ++fitRun
  nameSize.value = noteSize.value = spotInputWidth.value = undefined
  noteWraps.value = false
  if (!active.value || !onStone.value) return
  // Measure once the stone has its normal sizes and the site's font has loaded.
  await nextTick()
  await document.fonts?.ready
  const head = headEl.value
  if (!head || run !== fitRun) return
  const room = head.clientWidth - 1
  const name = head.querySelector('.map-popup-name')
  const note = head.querySelector('.map-popup-note')
  if (name && activeMarker.value) {
    nameSize.value = fitText(activeMarker.value.name, name, room).size
  }
  else if (name) {
    // Measured on the field itself, which has the bold font. The pencil icon shares the line:
    // 0.85em, plus the 4px gap.
    const field = name.querySelector('input') ?? name
    const pencil = parseFloat(getComputedStyle(name).fontSize) * 0.85 + 4
    const fit = fitText(spotName.value || 'Map location', field, room - pencil)
    nameSize.value = fit.size
    spotInputWidth.value = Math.ceil(fit.width) + 2
  }
  if (note && activeMarker.value?.note) {
    const fit = fitText(activeMarker.value.note, note, room)
    noteSize.value = fit.size
    // A note too long for one line even at the smallest size goes onto two.
    noteWraps.value = !fit.fits
  }
}
watch([active, spotName], fitStoneText)
const activeTile = computed(() => {
  const t = active.value
  if (!t) return null
  return t.kind === 'marker' ? { x: toTile(t.marker.x), y: toTile(t.marker.y) } : { x: t.x, y: t.y }
})

function iconFor(type: string) {
  let icon = icons.get(type)
  if (!icon) {
    const style = MARKER_TYPE_STYLE[type]
    const scale = style?.scale ?? 1
    const [w, h] = style?.size ?? [MARKER_ICON_SIZE, MARKER_ICON_SIZE]
    icon = L.icon({
      iconUrl: asset(markerIcon(type)),
      iconSize: [w * scale, h * scale],
      iconAnchor: [w * scale / 2, h * scale / 2],
      popupAnchor: [0, -h * scale / 2],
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

// Dev only: a spot as an entry for the markers list of a file in content/map/data/, in the
// files' one-line style. The type is left for the editor to fill in.
const isDev = import.meta.dev
function markerJson() {
  const t = active.value
  if (t?.kind !== 'spot') return ''
  return `{"type": "", "name": ${JSON.stringify(spotName.value.trim())}, "x": ${t.x}, "y": ${t.y}}`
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

// Place names: text only, which the mouse passes through to the map and markers below.
let labelLayers: { layer: Leaflet.Marker, zoom: number }[] = []

function syncLabels() {
  if (!map) return
  for (const { layer, zoom: from } of labelLayers) {
    const show = zoom.value >= from
    if (show && !map.hasLayer(layer)) layer.addTo(map)
    if (!show && map.hasLayer(layer)) layer.remove()
  }
}

function buildLabels() {
  for (const { layer } of labelLayers) layer.remove()
  labelLayers = props.labels.map((label) => {
    const text = document.createElement('span')
    text.textContent = label.name
    if (label.kind) text.classList.add(`map-label-${label.kind}`)
    if (label.size) text.classList.add(`map-label-${label.size}`)
    const layer = L.marker(toLatLng(label.x, label.y), {
      icon: L.divIcon({ className: 'map-label', html: text, iconSize: undefined }),
      interactive: false,
      keyboard: false,
      // Under the markers.
      zIndexOffset: -1_000_000,
    })
    return { layer, zoom: label.zoom ?? LABEL_MIN_ZOOM }
  })
  syncLabels()
}

// A hint to zoom in while no place names show yet. Once someone has zoomed in far enough to see
// them, it stays gone, even if they zoom back out.
const labelsFrom = computed(() => Math.min(...props.labels.map(l => l.zoom ?? LABEL_MIN_ZOOM)))
const sawLabels = ref(false)
watch(zoom, (z) => {
  if (z >= labelsFrom.value) sawLabels.value = true
})
const mapReady = ref(false)
const showZoomHint = computed(() => mapReady.value && props.labels.length > 0 && !sawLabels.value)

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

  // Widths of the whole scroll, rods included (the paper is 32px narrower). The stone has its
  // own fixed width, which falls between them.
  popup = L.popup({ className: 'map-popup', maxWidth: 340, minWidth: 280, autoPanPadding: [24, 24] })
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
  buildLabels()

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
  zoom.value = map.getZoom()
  mapReady.value = true
})

watch(() => props.hiddenTypes, syncLayers, { deep: true })
watch(() => props.markers, () => map && buildMarkers())
watch(() => props.labels, () => map && buildLabels())
watch(zoom, syncLabels)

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
      :style="{
        'background': facet.background,
        '--map-scroll-image': `url(${asset('images/parchment-bg.png')})`,
        '--map-stone-image': `url(${asset('images/stone-bg.png')})`,
      }"
    />

    <div
      v-if="canHover && cursor"
      class="pointer-events-none absolute right-2 bottom-2 z-[1000] rounded bg-default/85 px-2 py-1 font-mono text-xs text-highlighted shadow"
    >
      {{ cursor.x }}, {{ cursor.y }}
    </div>

    <!-- Centred in the part of the map the panel doesn't cover. -->
    <Transition
      enter-from-class="opacity-0"
      leave-to-class="opacity-0"
      enter-active-class="transition-opacity duration-500"
      leave-active-class="transition-opacity duration-500"
    >
      <div
        v-if="showZoomHint"
        class="pointer-events-none absolute bottom-4 z-[1000] flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-default/80 px-3 py-1 text-xs text-muted shadow backdrop-blur-sm"
        :style="{ left: `calc(${coveredLeft}px + (100% - ${coveredLeft}px) / 2)` }"
      >
        <UIcon
          name="i-lucide-zoom-in"
          class="size-3.5"
        />
        Zoom in to see place names
      </div>
    </Transition>

    <!-- Popup contents: a parchment scroll for markers with a popup page, a stone plaque for
         the rest (styles in assets/css/main.css). Both have the name at the top (the scroll's top
         rod, the stone's gold panel) and the coordinates at the bottom. Leaflet moves this
         element into its popup; Vue keeps updating it there. -->
    <div class="hidden">
      <div
        ref="popupEl"
        :class="onStone ? 'map-stone' : 'map-scroll'"
      >
        <template v-if="active">
          <!-- The name. Padded on both sides to stay clear of the close button and stay centred. -->
          <div
            ref="headEl"
            class="map-popup-head"
            :class="{ 'map-popup-note-wraps': noteWraps }"
          >
            <p
              v-if="activeMarker"
              class="map-popup-name truncate text-center font-semibold"
              :style="nameSize ? { fontSize: `${nameSize}px` } : undefined"
              :title="activeMarker.name"
            >
              {{ activeMarker.name }}
            </p>

            <!-- A spot: its name can be typed in, and goes into the copied link. A plain text
                 field: no box or focus ring, just the cursor. The placeholder clears while typing
                 so it doesn't have to be deleted first. -->
            <label
              v-else
              class="map-popup-name flex cursor-text items-center justify-center gap-1"
              :style="nameSize ? { fontSize: `${nameSize}px` } : undefined"
            >
              <input
                v-model="spotName"
                type="text"
                placeholder="Map location"
                aria-label="Name this location"
                :maxlength="NAME_MAX"
                :size="Math.max(spotName.length, 12)"
                :style="spotInputWidth ? { width: `${spotInputWidth}px` } : undefined"
                class="max-w-full min-w-0 bg-transparent text-center font-semibold outline-none placeholder:text-highlighted focus:placeholder:text-transparent"
                @keydown.enter="copy(shareLink(), 'Link copied')"
              >
              <UIcon
                name="i-lucide-pencil"
                class="size-[0.85em] shrink-0"
              />
            </label>

            <!-- On the stone, the note goes under the name. -->
            <p
              v-if="onStone && activeMarker?.note"
              class="map-popup-note truncate text-center italic"
              :style="noteSize ? { fontSize: `${noteSize}px` } : undefined"
              :title="activeMarker.note"
            >
              {{ activeMarker.note }}
            </p>
          </div>

          <!-- The scroll's paper: the note and the popup page. -->
          <div
            v-if="!onStone"
            class="map-scroll-paper"
          >
            <p
              v-if="activeMarker?.note"
              class="text-center text-xs text-muted italic"
            >
              {{ activeMarker.note }}
            </p>
            <ContentRenderer
              v-if="activeNote"
              :value="activeNote"
              :components="{ img: MapPopupImg }"
              class="map-popup-content"
              :class="{ 'mt-1.5': activeMarker?.note }"
            />
          </div>

          <!-- Where it is, and a link to it. -->
          <div class="map-popup-foot flex items-center gap-1">
            <span class="mr-auto font-mono">{{ activeTile?.x }}, {{ activeTile?.y }}</span>
            <NuxtLink
              v-if="activeMarker?.link"
              :to="activeMarker.link"
              class="map-popup-button"
            >
              <UIcon
                name="i-lucide-book-open"
                class="size-3"
              />
              Open page
            </NuxtLink>
            <button
              v-if="isDev && active.kind === 'spot'"
              type="button"
              class="map-popup-button font-mono"
              title="Copy as a map marker (dev only)"
              @click="copy(markerJson(), 'Marker JSON copied')"
            >
              {}
            </button>
            <button
              type="button"
              class="map-popup-button"
              @click="copy(shareLink(), 'Link copied')"
            >
              <UIcon
                name="i-lucide-link"
                class="size-3"
              />
              Copy link
            </button>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
