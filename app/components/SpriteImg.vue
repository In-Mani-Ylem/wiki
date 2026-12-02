<script setup lang="ts">
// A game sprite, scaled up by a whole number (up to `maxScale`) to fill `box` pixels
// with crisp pixels. Small creatures (cats, chickens) are only ~25px tall,
// so without this they'd be specks. Big sprites are shrunk to fit as usual.
const props = withDefaults(defineProps<{ src: string, alt: string, box: number, maxScale?: number, lazy?: boolean }>(), { maxScale: 3, lazy: false })

const el = ref<{ $el: HTMLImageElement } | null>(null)
const width = ref<number | null>(null)

function measure() {
  const img = el.value?.$el
  if (!img?.naturalWidth) return
  const longest = Math.max(img.naturalWidth, img.naturalHeight)
  const scale = Math.max(1, Math.min(props.maxScale, Math.floor(props.box / longest)))
  width.value = img.naturalWidth * scale
}

onMounted(() => {
  if (el.value?.$el.complete) measure()
})
</script>

<template>
  <NuxtImg
    ref="el"
    :src="src"
    :alt="alt"
    densities="x1"
    :loading="lazy ? 'lazy' : undefined"
    class="max-w-full object-contain [image-rendering:pixelated]"
    :style="{ maxHeight: `${box}px`, width: width ? `${width}px` : undefined }"
    @load="measure"
  />
</template>
