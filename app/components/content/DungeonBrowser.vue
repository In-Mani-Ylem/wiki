<script setup lang="ts">
// Every dungeon page as a card with a map of one of its levels, the creatures found there, and a
// search that matches dungeons and creatures alike ("lich" lists each level liches spawn on).
// The search is kept in ?q= so it can be linked to.
import { joinURL } from 'ufo'

const route = useRoute()
const router = useRouter()
const { app } = useRuntimeConfig()
const worldMap = joinURL(app.baseURL, FELUCCA.image)

const { data } = await useAsyncData('dungeon-browser', async () => {
  const [dungeons, creatures] = await Promise.all([
    queryCollection('content')
      .where('path', 'LIKE', `${DUNGEONS_PATH}/%`)
      .select('path', 'title', 'dungeon')
      .all(),
    queryCollection('content')
      .where('path', 'LIKE', '/tools/bestiary/%')
      .select('path', 'title', 'creature', 'aliases')
      .all(),
  ])
  return { dungeons, creatures }
})

const dungeons = computed(() => (data.value?.dungeons ?? [])
  .filter(d => d.dungeon)
  .sort((a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' })))
const sprites = computed(() => new Map((data.value?.creatures ?? [])
  .filter(c => c.creature)
  .map(c => [c.path.split('/').pop()!, { image: c.creature!.image, title: c.title }])))

const isEntrance = (l: DungeonLevel) => /entrance/i.test(l.name)
const realLevels = (d: Dungeon) => d.levels.filter(l => !isEntrance(l))

/** Each creature once, in the order they are first met going down. */
function roster(d: Dungeon) {
  const seen = new Set<string>()
  return d.levels.flatMap(l => l.spawn ?? []).filter((name) => {
    const slug = creatureSlug(name)
    if (seen.has(slug)) return false
    seen.add(slug)
    return true
  })
}

/** The background that shows `b` of the world map, filling the box it is put in. */
function thumbStyle(b: DungeonBounds) {
  const { width: W, height: H } = FELUCCA
  return {
    aspectRatio: `${b.width} / ${b.height}`,
    backgroundImage: `url(${worldMap})`,
    backgroundSize: `${(W / b.width) * 100}% ${(H / b.height) * 100}%`,
    backgroundPosition: `${(b.x / (W - b.width)) * 100}% ${(b.y / (H - b.height)) * 100}%`,
  }
}
/** The level shown on the card: the biggest one, which says most about the place. */
const cardLevel = (d: Dungeon) => [...(realLevels(d).length ? realLevels(d) : d.levels)]
  .sort((a, b) => b.bounds.width * b.bounds.height - a.bounds.width * a.bounds.height)[0]!

const search = ref(typeof route.query.q === 'string' ? route.query.q : '')
watch(search, q => router.replace({ query: { ...route.query, q: q.trim() || undefined } }))
const query = computed(() => search.value.trim().toLowerCase())

// A creature's other names (its Bestiary page's aliases, e.g. in-game names), lowercased.
const aliases = computed(() => new Map((data.value?.creatures ?? [])
  .map(c => [c.path.split('/').pop()!, (c.aliases ?? []).map(a => a.toLowerCase())])))
const creatureMatches = (name: string, q: string) =>
  name.toLowerCase().includes(q) || (aliases.value.get(creatureSlug(name)) ?? []).some(a => a.includes(q))

// For each dungeon, the levels whose creatures match the search.
const results = computed(() => dungeons.value.map((d) => {
  const q = query.value
  const nameMatch = !q || d.title.toLowerCase().includes(q)
  const levels = q
    ? d.dungeon!.levels
        .map((l, i) => ({ level: l, index: i, matches: (l.spawn ?? []).filter(s => creatureMatches(s, q)) }))
        .filter(m => m.matches.length)
    : []
  return { page: d, nameMatch, levels }
}).filter(r => r.nameMatch || r.levels.length))

const levelLink = (path: string, index: number) => ({ path, query: { level: levelParam(index) } })
</script>

<template>
  <div class="not-prose">
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <UInput
        v-model="search"
        icon="i-lucide-search"
        placeholder="Search dungeons or creatures…"
        class="w-full sm:w-72"
      />
      <span class="ml-auto text-sm text-muted tabular-nums">
        {{ results.length }} of {{ dungeons.length }}
      </span>
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <article
        v-for="{ page, levels } in results"
        :key="page.path"
        class="group relative flex flex-col overflow-hidden rounded-lg border border-default bg-elevated/40 transition-colors hover:border-primary"
      >
        <!-- The map, with the name over its lower edge. -->
        <NuxtLink
          :to="page.path"
          class="relative block h-48 overflow-hidden bg-black"
          :aria-label="page.title"
        >
          <div class="absolute inset-0 p-4 pb-10 transition-transform duration-500 group-hover:scale-105">
            <DungeonThumb
              :bounds="cardLevel(page.dungeon!).bounds"
              :hide="cardLevel(page.dungeon!).hide"
              :alt="`Map of ${page.title}, ${cardLevel(page.dungeon!).name}`"
            />
          </div>
          <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgb(0_0_0/0.75))]" />
          <div class="pointer-events-none absolute inset-x-0 bottom-0 flex items-end gap-2 bg-gradient-to-t from-black via-black/70 to-transparent px-3 pt-10 pb-2.5">
            <span class="font-avatar text-2xl leading-none text-white drop-shadow group-hover:text-primary">{{ page.title }}</span>
            <span class="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-xs text-white/80 backdrop-blur">
              {{ realLevels(page.dungeon!).length }} level{{ realLevels(page.dungeon!).length === 1 ? '' : 's' }}
            </span>
          </div>
        </NuxtLink>

        <div class="flex flex-1 flex-col gap-2 p-3">
          <p
            v-if="page.dungeon!.summary"
            class="text-sm text-muted"
          >
            {{ page.dungeon!.summary }}
          </p>

          <!-- The search matched creatures: which levels they are on. -->
          <ul
            v-if="levels.length"
            class="relative z-10 space-y-1 text-sm"
          >
            <li
              v-for="m in levels"
              :key="m.index"
            >
              <NuxtLink
                :to="levelLink(page.path, m.index)"
                class="flex items-center gap-2 rounded-md bg-primary/10 px-2 py-1 hover:bg-primary/20"
              >
                <span class="font-semibold text-primary">{{ m.level.name }}</span>
                <span class="truncate text-muted">{{ m.matches.join(', ') }}</span>
                <UIcon
                  v-if="m.level.spawn_source === 'stratics'"
                  name="i-lucide-circle-help"
                  class="ml-auto size-3.5 shrink-0 text-warning"
                  title="From Stratics, unverified"
                />
              </NuxtLink>
            </li>
          </ul>

          <!-- Creatures, as sprites -->
          <div
            v-else-if="roster(page.dungeon!).length"
            class="mt-auto flex flex-wrap items-end gap-1 pt-1"
          >
            <template
              v-for="name in roster(page.dungeon!).slice(0, 8)"
              :key="name"
            >
              <UTooltip :text="name">
                <div class="flex size-10 items-center justify-center rounded border border-default/60 bg-default/60">
                  <SpriteImg
                    v-if="sprites.get(creatureSlug(name))"
                    :src="sprites.get(creatureSlug(name))!.image"
                    :alt="name"
                    :box="34"
                    :max-scale="1"
                    lazy
                  />
                  <UIcon
                    v-else
                    name="i-lucide-skull"
                    class="size-4 text-dimmed"
                  />
                </div>
              </UTooltip>
            </template>
            <span
              v-if="roster(page.dungeon!).length > 8"
              class="ml-1 text-xs text-muted"
            >+{{ roster(page.dungeon!).length - 8 }} more</span>
          </div>
        </div>
      </article>
    </div>

    <p
      v-if="!results.length"
      class="py-12 text-center text-muted"
    >
      No dungeon or creature matches that search.
    </p>
  </div>
</template>
