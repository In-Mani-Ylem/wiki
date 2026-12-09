<script setup lang="ts">
import { joinURL } from 'ufo'

const { data: navigation } = await useAsyncData('navigation', async () => {
  const items = await queryCollectionNavigation('content', ['sidebar_position'])
  return sortBySidebarPosition(flattenLoneIndexes(items ?? []))
})
const { data: files } = useLazyAsyncData('search', () => queryCollectionSearchSections('content'), {
  server: false,
})

provide('navigation', navigation)

const { app } = useRuntimeConfig()
const headerIcon = joinURL(app.baseURL, 'images/create-food-spell.png')

// The mobile menu shows the whole tree, with every section collapsed except the one
// containing the current page. It is only built when opened, after navigation has settled.
// (The desktop sidebar is WikiSidebar, in layouts/default.vue.)
const route = useRoute()
const sidebarNavigation = computed(() => withOpenState(navigation.value ?? [], route.path))

// Search terms that open media in place of search results, keyed by hashText of the lowercased term.
const SEARCH_MEDIA: Record<number, string> = {
  0xA1E1A971: 'TkFoOW9MczY3Q3c=',
}
const { open: searchOpen } = useContentSearch()
const searchTerm = ref('')
const media = ref<string | null>(null)
watch(searchTerm, (term) => {
  const found = SEARCH_MEDIA[hashText(term.toLowerCase())]
  if (!found) return
  searchOpen.value = false
  searchTerm.value = ''
  media.value = found
})

useHead({
  htmlAttrs: { lang: 'en' },
})
useSeoMeta({
  titleTemplate: '%s – In Mani Ylem',
  ogSiteName: 'In Mani Ylem',
})
</script>

<template>
  <UApp>
    <NuxtRouteAnnouncer />

    <UHeader>
      <!-- The site name and icon, then search: a search box from tablet width up, its icon on
           phones. The header keeps its own height (--ui-header-height); the title and icon fit
           inside it. -->
      <template #left>
        <ULink
          to="/"
          aria-label="In Mani Ylem"
          class="flex shrink-0 items-center gap-2 font-avatar text-2xl text-highlighted sm:text-3xl"
        >
          In Mani Ylem
          <img
            :src="headerIcon"
            alt=""
            width="70"
            height="70"
            class="size-9 rounded-sm sm:size-11"
          >
        </ULink>
        <UContentSearchButton
          :collapsed="false"
          label="Search"
          class="ms-4 hidden sm:flex"
        />
        <UContentSearchButton class="sm:hidden" />
      </template>

      <template #right>
        <UButton
          icon="i-custom-discord"
          to="https://discord.gg/4wKWPxAzyK"
          target="_blank"
          color="neutral"
          variant="ghost"
          aria-label="In Mani Ylem on Discord"
        />
        <UColorModeButton />
      </template>

      <template #body>
        <UContentNavigation
          :navigation="sidebarNavigation"
          highlight
        >
          <template #link-trailing="{ link, ui }">
            <NavLinkTrailing :link="link" :ui="ui" />
          </template>
        </UContentNavigation>
      </template>
    </UHeader>

    <UMain>
      <!-- Pages use layouts/default.vue (with the sidebar) unless they pick another layout. -->
      <NuxtLayout>
        <NuxtPage />
      </NuxtLayout>
    </UMain>

    <!-- Full-width pages (the map) fill the screen below the header, so they have no footer. -->
    <UFooter v-if="route.meta.layout !== 'full-width'">
      <template #left>
        <p class="text-sm text-muted">
          In Mani Ylem – an Ultima Online shard
        </p>
      </template>
    </UFooter>

    <ClientOnly>
      <LazyUContentSearch
        v-model:search-term="searchTerm"
        :files="files ?? []"
        :navigation="navigation ?? []"
      />
      <MediaOverlay
        v-if="media"
        :media="media"
        @close="media = null"
      />
    </ClientOnly>
  </UApp>
</template>
