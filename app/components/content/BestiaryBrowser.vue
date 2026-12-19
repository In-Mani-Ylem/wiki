<script setup lang="ts">
// Grid of every bestiary page with search and a type filter. Clicking a card
// opens the creature in a side panel; the card is still a real link, so the
// page is reachable (and gets prerendered) without JavaScript.
// The open creature is kept in ?creature=<slug> so the panel can be linked to.
// The filters are kept in ?type= and ?slayer= while no creature is open; opening
// one swaps them for ?creature=, and closing it puts back the current filters.

const route = useRoute()
const router = useRouter()

const { data: creatures } = await useAsyncData('bestiary-list', () =>
  queryCollection('content')
    .where('path', 'LIKE', '/world/bestiary/%')
    .select('path', 'title', 'creature', 'aliases')
    .all(),
)

const list = computed(() =>
  (creatures.value ?? [])
    .filter(c => c.creature)
    .sort((a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' })),
)

const labelsOf = creatureLabels

const slugOf = (path: string) => path.split('/').pop()!
const selectedSlug = computed(() => (typeof route.query.creature === 'string' ? route.query.creature : null))

const fromQuery = (key: string) => (typeof route.query[key] === 'string' ? route.query[key] : 'all')

const search = ref('')
const type = ref(fromQuery('type'))
const typeItems = computed(() => [
  { label: 'All types', value: 'all' },
  ...[...new Set(list.value.flatMap(c => labelsOf(c.creature!)))].sort().map(t => ({ label: t, value: t })),
])

// Slayer filter, grouped super slayer first then its lesser slayers. Slayers no
// creature has yet are left out, so every choice shows something.
const slayer = ref(fromQuery('slayer'))
const slayerItems = computed(() => {
  const present = new Set(list.value.flatMap(c => c.creature!.slayers ?? []))
  const groups = SLAYER_GROUPS
    .map(g => [g.super, ...g.lesser].filter(s => present.has(s)))
    .map((names, i) => names.length
      ? [{ type: 'label' as const, label: SLAYER_GROUPS[i]!.group }, ...names.map(s => ({ label: s, value: s }))]
      : [])
    .filter(g => g.length)
  return [[{ label: 'Any slayer', value: 'all' }], ...groups]
})

// Dungeon filter: the creatures listed on a dungeon's page, by the dungeon's page name.
const { data: dungeonPages } = await useAsyncData('bestiary-dungeons', () =>
  queryCollection('content')
    .where('path', 'LIKE', `${DUNGEONS_PATH}/%`)
    .select('path', 'title', 'dungeon')
    .all(),
)
const dungeonCreatures = computed(() => {
  const map = new Map<string, Set<string>>()
  for (const d of dungeonPages.value ?? []) {
    if (!d.dungeon) continue
    map.set(slugOf(d.path), new Set(d.dungeon.levels.flatMap(l => (l.spawn ?? []).map(creatureSlug))))
  }
  return map
})
const dungeon = ref(fromQuery('dungeon'))
const dungeonItems = computed(() => [
  { label: 'Any dungeon', value: 'all' },
  ...(dungeonPages.value ?? [])
    .filter(d => d.dungeon)
    .sort((a, b) => a.title.localeCompare(b.title))
    .map(d => ({ label: d.title, value: slugOf(d.path) })),
])

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  return list.value.filter(c =>
    (type.value === 'all' || labelsOf(c.creature!).includes(type.value))
    && (slayer.value === 'all' || (c.creature!.slayers ?? []).includes(slayer.value))
    && (dungeon.value === 'all' || !!dungeonCreatures.value.get(dungeon.value)?.has(slugOf(c.path)))
    && (!q || c.title.toLowerCase().includes(q) || (c.aliases ?? []).some(a => a.toLowerCase().includes(q))),
  )
})

// The filters as query params; 'all' is left out of the URL.
const filterQuery = () => ({
  type: type.value === 'all' ? undefined : type.value,
  slayer: slayer.value === 'all' ? undefined : slayer.value,
  dungeon: dungeon.value === 'all' ? undefined : dungeon.value,
})

watch([type, slayer, dungeon], () => {
  if (!selectedSlug.value) router.replace({ query: { ...route.query, ...filterQuery() } })
})

// Follow the URL when it changes from outside (back/forward, a link to ?type=Undead).
watch(() => [route.query.type, route.query.slayer, route.query.dungeon], () => {
  if (selectedSlug.value) return
  type.value = fromQuery('type')
  slayer.value = fromQuery('slayer')
  dungeon.value = fromQuery('dungeon')
})

const open = computed({
  get: () => !!selectedSlug.value,
  set: (value: boolean) => {
    if (!value) router.replace({ query: { ...route.query, creature: undefined, ...filterQuery() } })
  },
})

function select(path: string) {
  router.replace({ query: { ...route.query, type: undefined, slayer: undefined, dungeon: undefined, creature: slugOf(path) } })
}

const { data: selected } = useAsyncData(
  () => `bestiary-${selectedSlug.value ?? 'none'}`,
  () => (selectedSlug.value ? queryCollection('content').path(`/world/bestiary/${selectedSlug.value}`).first() : Promise.resolve(null)),
  { watch: [selectedSlug], server: false },
)
</script>

<template>
  <div class="not-prose">
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <UInput
        v-model="search"
        icon="i-lucide-search"
        placeholder="Search creatures…"
        class="w-full sm:w-64"
      />
      <USelect
        v-model="type"
        :items="typeItems"
        icon="i-lucide-shapes"
        class="w-40"
      />
      <USelect
        v-model="slayer"
        :items="slayerItems"
        icon="i-lucide-sword"
        class="w-48"
      />
      <USelect
        v-model="dungeon"
        :items="dungeonItems"
        icon="i-lucide-castle"
        class="w-44"
      />
      <span class="ml-auto text-sm text-muted tabular-nums">
        {{ filtered.length }} of {{ list.length }}
      </span>
    </div>

    <div class="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
      <NuxtLink
        v-for="c in filtered"
        :key="c.path"
        :to="c.path"
        class="group flex flex-col gap-2 rounded-lg border border-default bg-elevated/40 p-3 transition-colors hover:border-primary hover:bg-elevated"
        :class="{ 'border-primary': selectedSlug === slugOf(c.path) }"
        @click.prevent="select(c.path)"
      >
        <div class="flex h-28 items-center justify-center">
          <SpriteImg
            :src="c.creature!.image"
            :alt="c.title"
            :box="112"
            lazy
          />
        </div>
        <div class="truncate font-medium text-highlighted group-hover:text-primary">
          {{ c.title }}
        </div>
        <div class="flex flex-wrap gap-1">
          <UBadge
            v-for="label in labelsOf(c.creature!)"
            :key="label"
            :label="label"
            color="neutral"
            variant="subtle"
            size="sm"
          />
        </div>
      </NuxtLink>
    </div>

    <p
      v-if="!filtered.length"
      class="py-12 text-center text-muted"
    >
      No creatures match that search.
    </p>

    <USlideover
      v-model:open="open"
      :title="selected?.title ?? ''"
      :description="selected?.creature ? labelsOf(selected.creature).join(' · ') : ''"
      :ui="{ content: 'max-w-xl' }"
    >
      <template #body>
        <div v-if="selected?.creature">
          <CreatureInfo
            :creature="selected.creature"
            :name="selected.title"
            :path="selected.path"
          />
          <ContentRenderer
            :value="selected"
            class="mt-8"
          />
        </div>
      </template>
    </USlideover>
  </div>
</template>
