<script setup lang="ts">
import type { ContentNavigationItem } from '@nuxt/content'
import { findPageBreadcrumb } from '@nuxt/content/utils'
import { mapContentNavigation } from '@nuxt/ui/utils/content'

const route = useRoute()
const navigation = inject<Ref<ContentNavigationItem[] | null>>('navigation')

// Open state has to come from this page's own route: the app-level route still points at
// the previous page while this one is being created, which opened the wrong group.
const sidebarNavigation = computed(() => withOpenState(navigation?.value ?? [], route.path))

const { data: page } = await useAsyncData('page-' + route.path, () => {
  return queryCollection('content').path(route.path).first()
})

if (!page.value) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })
}

// Built from the sorted menu, so previous/next follows sidebar_position rather than the filename.
const surround = computed(() => pageSurround(navigation?.value ?? [], page.value?.path ?? ''))

// Folders without an index page (such as "Circles") have nothing to link to,
// so their breadcrumb entry is shown as plain text instead of a dead link.
const breadcrumb = computed(() =>
  mapContentNavigation(
    findPageBreadcrumb(navigation?.value ?? [], page.value?.path)
      .map(item => (item.page === false ? { ...item, path: '' } : item)),
  ).map(({ icon, sidebar_position, ...link }) => link),
)

useSeoMeta({
  title: page.value.title,
  description: page.value.description,
})
</script>

<template>
  <UContainer v-if="page">
    <UPage>
      <template #left>
        <UPageAside>
          <UContentNavigation
            :navigation="sidebarNavigation"
            highlight
          />
        </UPageAside>
      </template>

      <!-- No description here: Nuxt Content auto-generates one from the first paragraph,
           which would show the same text twice. It is still used for SEO meta tags above. -->
      <UPageHeader :title="page.title">
        <template
          v-if="breadcrumb.length > 1"
          #headline
        >
          <UBreadcrumb :items="breadcrumb" />
        </template>
      </UPageHeader>

      <UPageBody>
        <div
          v-if="page.status === 'needs-review'"
          class="mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning"
        >
          <UIcon
            name="i-lucide-triangle-alert"
            class="size-4 shrink-0"
          />
          <span>Imported from the legacy wiki (2007), may be out of date.</span>
          <ULink
            v-if="page.source"
            :to="page.source"
            target="_blank"
            class="font-medium underline underline-offset-2"
          >
            View original
          </ULink>
        </div>

        <!-- Creature pages have a special header with the creature's image and stats. -->
        <template v-if="page.creature">
          <ULink
            to="/bestiary"
            class="mb-6 inline-flex items-center gap-1 text-sm text-muted hover:text-primary"
          >
            <UIcon
              name="i-lucide-arrow-left"
              class="size-4"
            />
            Bestiary
          </ULink>
          <CreatureInfo
            :creature="page.creature"
            :name="page.title"
            :path="page.path"
            class="mb-8"
          />
        </template>

        <ContentRenderer :value="page" />

        <USeparator v-if="surround?.some(Boolean)" />
        <UContentSurround :surround="surround ?? []" />
      </UPageBody>

      <template
        v-if="(page.body?.toc?.links?.length ?? 0) > 1"
        #right
      >
        <UContentToc :links="page.body.toc.links" />
      </template>
    </UPage>
  </UContainer>
</template>
