<script setup lang="ts">
import type { ContentNavigationLink } from '@nuxt/ui'

// The right-hand end of a sidebar entry, used in UContentNavigation's link-trailing slot (the desktop
// sidebar and the mobile menu). Filling that slot replaces Nuxt UI's own trailing content, so the
// group chevron is drawn here again, with the same classes so it still turns when a group opens.
// The map link gets its icon in the same spot, lining up with the chevrons.

defineProps<{
  link: ContentNavigationLink
  // The navigation's style functions, as handed to the slot.
  ui: { linkTrailingIcon: (options?: { class?: unknown }) => string }
}>()

const appConfig = useAppConfig()
</script>

<template>
  <img
    v-if="link.path === '/map'"
    src="/images/world.png"
    alt=""
    class="size-5 shrink-0 object-contain"
  >
  <UIcon
    v-else-if="link.children?.length"
    :name="link.trailingIcon || appConfig.ui.icons.chevronDown"
    :class="ui.linkTrailingIcon({ class: link.ui?.linkTrailingIcon })"
  />
</template>
