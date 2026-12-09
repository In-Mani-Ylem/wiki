<script setup lang="ts">
// Full-screen media overlay: fades the page to black, then fades in an embedded video.
// Escape or the close button closes it.

const props = defineProps<{ media: string }>()
const emit = defineEmits<{ close: [] }>()

const src = computed(() => `https://www.youtube-nocookie.com/embed/${atob(props.media)}?autoplay=1&rel=0`)
const PAGE_FADE_MS = 2000
const MEDIA_FADE_MS = 5000

// 'start': nothing shown yet; 'dark': the page has faded out; 'media': the video is fading in.
const phase = ref<'start' | 'dark' | 'media'>('start')
const loaded = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') emit('close')
}

onMounted(() => {
  // Wait a frame so the black layer is drawn transparent first and its fade can run.
  requestAnimationFrame(() => {
    phase.value = 'dark'
    // The video is only added once the page is dark, so it doesn't start playing under the fade.
    timer = setTimeout(() => (phase.value = 'media'), PAGE_FADE_MS)
  })
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  clearTimeout(timer)
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div
    class="fixed inset-0 z-[1000] bg-black transition-opacity ease-in-out"
    :class="phase === 'start' ? 'opacity-0' : 'opacity-100'"
    :style="{ transitionDuration: `${PAGE_FADE_MS}ms` }"
  >
    <iframe
      v-if="phase === 'media'"
      :src="src"
      title="Video"
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      allowfullscreen
      class="size-full border-0 transition-opacity ease-in"
      :class="loaded ? 'opacity-100' : 'opacity-0'"
      :style="{ transitionDuration: `${MEDIA_FADE_MS}ms` }"
      @load="loaded = true"
    />
    <UButton
      icon="i-lucide-x"
      color="neutral"
      variant="ghost"
      aria-label="Close"
      class="absolute end-3 top-3 text-white/60 hover:text-white"
      @click="emit('close')"
    />
  </div>
</template>
