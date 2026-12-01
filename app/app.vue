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
// (The desktop sidebar is WikiSidebar, below.)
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
      <!-- The sidebar sits here rather than in the page, so it survives page changes and keeps
           its scroll position and opened groups. The page fills the centre column. -->
      <UContainer>
        <UPage>
          <template #left>
            <UPageAside>
              <WikiSidebar />
            </UPageAside>
          </template>

          <NuxtPage />
        </UPage>
      </UContainer>
    </UMain>

    <UFooter>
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
