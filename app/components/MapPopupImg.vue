<script setup lang="ts">
// Images in map popups. Popups are only drawn in the browser, so the build never sees
// their images and can't make the resized copies other wiki pages use (/_ipx/...).
// These load the original file from public/images instead.
defineOptions({ inheritAttrs: false })
</script>

<template>
  <ProseImg
    v-bind="$attrs"
    provider="none"
  />
</template>
