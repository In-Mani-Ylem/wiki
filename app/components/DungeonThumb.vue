<script setup lang="ts">
// A small picture of one dungeon level: its rectangle of the world map, drawn into a canvas at one
// pixel per tile. The canvas keeps the level's proportions, and the page scales it up with sharp
// pixels. Every thumbnail shares the one world map image, which the browser loads once.
import { joinURL } from 'ufo'

const props = defineProps<{ bounds: DungeonBounds, hide?: DungeonBounds[], alt: string }>()

const { app } = useRuntimeConfig()
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')

let worldMap: Promise<HTMLImageElement> | undefined
function loadWorldMap() {
  worldMap ??= new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = joinURL(app.baseURL, FELUCCA.image)
  })
  return worldMap
}

async function draw() {
  const el = canvas.value
  if (!el) return
  const { x, y, width, height } = props.bounds
  el.width = width
  el.height = height
  const img = await loadWorldMap()
  const ctx = el.getContext('2d')
  if (!ctx) return
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(img, x, y, width, height, 0, 0, width, height)
  // Parts of the rectangle that belong to another level, darkened as on the level map.
  ctx.fillStyle = 'rgb(0 0 0 / 0.82)'
  for (const h of props.hide ?? []) ctx.fillRect(h.x - x, h.y - y, h.width, h.height)
}

onMounted(draw)
watch(() => [props.bounds, props.hide], draw, { deep: true })
</script>

<template>
  <canvas
    ref="canvas"
    role="img"
    :aria-label="alt"
    :width="bounds.width"
    :height="bounds.height"
    class="size-full object-contain [image-rendering:pixelated]"
  />
</template>
