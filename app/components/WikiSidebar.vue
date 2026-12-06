<script setup lang="ts">
import type { ContentNavigationItem } from '@nuxt/content'

// The desktop sidebar. It lives in the default layout, outside the pages, so it is not rebuilt on every
// page change: its scroll position and the groups the reader opened stay as they were.

const navigation = inject<Ref<ContentNavigationItem[] | null>>('navigation')
const router = useRouter()

const currentPath = () => router.currentRoute.value.path
const build = () => withOpenState(navigation?.value ?? [], currentPath())

// Which groups start open is only read when the menu is built, so these items are only
// recomputed when the menu has to be rebuilt (see below).
const items = shallowRef(build())
const version = ref(0)
const root = useTemplateRef<HTMLElement>('root')

function rebuild() {
  items.value = build()
  version.value++
}

watch(() => navigation?.value, rebuild)

// After a page change, make sure the current page can be seen in the menu. If the reader got
// there from search or a link in the text, its group may be collapsed; only then is the menu
// rebuilt, which opens that group (and closes the others, as on a fresh load).
const nuxtApp = useNuxtApp()
const unhook = nuxtApp.hook('page:finish', async () => {
  await nextTick()
  if (!root.value || !isInNavigation(navigation?.value ?? [], currentPath())) return
  // Links inside collapsed groups are not in the page at all, so look for the current page's link.
  const href = normalizePath(router.resolve(currentPath()).href)
  const visible = [...root.value.querySelectorAll('a[data-slot="link"]')]
    .some(link => normalizePath(link.getAttribute('href') ?? '') === href)
  if (!visible) rebuild()
})
onBeforeUnmount(unhook)
</script>

<template>
  <div ref="root">
    <UContentNavigation
      :key="version"
      :navigation="items"
      highlight
    >
      <template #link-trailing="{ link, ui }">
        <NavLinkTrailing :link="link" :ui="ui" />
      </template>
    </UContentNavigation>
  </div>
</template>
