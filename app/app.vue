<script setup lang="ts">
const { data: navigation } = await useAsyncData('navigation', async () => {
  const items = await queryCollectionNavigation('content', ['sidebar_position'])
  return sortBySidebarPosition(items ?? [])
})
const { data: files } = useLazyAsyncData('search', () => queryCollectionSearchSections('content'), {
  server: false,
})

provide('navigation', navigation)

// The mobile menu shows the whole tree, with every section collapsed except the one
// containing the current page. It is only built when opened, after navigation has settled.
// (The desktop sidebar is WikiSidebar, in layouts/default.vue.)
const route = useRoute()
const sidebarNavigation = computed(() => withOpenState(navigation.value ?? [], route.path))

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

    <UHeader
      title="In Mani Ylem"
      to="/"
    >
      <template #right>
        <UContentSearchButton />
        <UColorModeButton />
      </template>

      <template #body>
        <UContentNavigation
          :navigation="sidebarNavigation"
          highlight
        />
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
        :files="files ?? []"
        :navigation="navigation ?? []"
      />
    </ClientOnly>
  </UApp>
</template>
