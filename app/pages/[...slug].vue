<script setup lang="ts">
import type { ContentNavigationItem } from '@nuxt/content'
import { findPageBreadcrumb } from '@nuxt/content/utils'
import { mapContentNavigation } from '@nuxt/ui/utils/content'

const route = useRoute()
const navigation = inject<Ref<ContentNavigationItem[] | null>>('navigation')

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

// The "On this page" list only appears when there is more than one heading to jump to.
const tocLinks = computed(() => page.value?.body?.toc?.links ?? [])
const hasToc = computed(() => tocLinks.value.length > 1)

useSeoMeta({
  title: page.value.title,
  description: page.value.description,
})
</script>

<template>
  <!-- The sidebar is in layouts/default.vue. This grid splits the remaining 8 columns so the text and the
       "On this page" list keep the same widths as a single 10-column page with a sidebar. -->
  <UPage
    v-if="page"
    :ui="{ root: 'lg:grid-cols-8', center: hasToc ? 'lg:col-span-6' : 'lg:col-span-8' }"
  >
    <!-- No description here: Nuxt Content auto-generates one from the first paragraph,
         which would show the same text twice. It is still used for SEO meta tags above. -->
    <UPageHeader :title="page.title">
      <template
        v-if="breadcrumb.length > 1"
        #headline
      >
        <UBreadcrumb :items="breadcrumb" />
      </template>
      <!-- Under the title: skills with anti-macro code (anti_macro: true in the page's frontmatter). Links to the
           Macroing page, which explains it, since the tooltip doesn't show on touch screens. -->
      <div
        v-if="page.anti_macro"
        class="mt-3"
      >
        <UTooltip text="Using this skill on the same target repeatedly limits gains. Vary your targets.">
          <ULink
            to="/server/macroing"
            class="inline-flex"
          >
            <UBadge
              label="Anti-macro"
              icon="i-lucide-repeat"
              color="neutral"
              variant="subtle"
              size="lg"
              :ui="{ leadingIcon: 'text-error' }"
            />
          </ULink>
        </UTooltip>
      </div>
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
          to="/world/bestiary"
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

      <!-- Dungeon pages: levels with their maps and creatures, above the notes. -->
      <DungeonInfo
        v-if="page.dungeon"
        :dungeon="page.dungeon"
        :name="page.title"
        :path="page.path"
        class="mb-10"
      />

      <ContentRenderer :value="page" />

      <!-- No previous/next links in the bestiary: its pages aren't a reading order. -->
      <template v-if="!page.path.startsWith('/world/bestiary')">
        <USeparator v-if="surround?.some(Boolean)" />
        <UContentSurround :surround="surround ?? []" />
      </template>
    </UPageBody>

    <template
      v-if="hasToc"
      #right
    >
      <UContentToc :links="tocLinks" />
    </template>
  </UPage>
</template>
