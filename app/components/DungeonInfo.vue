<script setup lang="ts">
// The generated part of a dungeon page: a tab per level with its map and the creatures there.
// Data comes from the page's `dungeon` front matter (see content.config.ts). The open level is
// kept in ?level=<n> (from 1), so a link can point at one.
const props = defineProps<{ dungeon: Dungeon, name: string, path: string }>()

const NuxtLink = resolveComponent('NuxtLink')
const route = useRoute()
const router = useRouter()

const editUrl = computed(() => `https://github.com/In-Mani-Ylem/wiki/edit/main/content${props.path}.md`)

const levelIndex = computed({
  get: () => {
    const n = Number(route.query.level) - 1
    return Number.isInteger(n) && n >= 0 && n < props.dungeon.levels.length ? n : firstLevel.value
  },
  set: (i: number) => router.replace({ query: { ...route.query, level: levelParam(i) } }),
})
// Open on the first real level rather than the entrance, when there is one.
const firstLevel = computed(() => {
  const i = props.dungeon.levels.findIndex(l => !/entrance/i.test(l.name))
  return i === -1 ? 0 : i
})
const level = computed(() => props.dungeon.levels[levelIndex.value]!)

// Bestiary pages, to give each creature its sprite and a link.
const { data: bestiary } = await useAsyncData('bestiary-sprites', () =>
  queryCollection('content')
    .where('path', 'LIKE', '/tools/bestiary/%')
    .select('path', 'title', 'creature')
    .all(),
)
const bySlug = computed(() => new Map((bestiary.value ?? [])
  .filter(p => p.creature)
  .map(p => [p.path.split('/').pop()!, p])))
const creatures = computed(() => (level.value.spawn ?? []).map((name) => {
  const page = bySlug.value.get(creatureSlug(name))
  return { name, path: page?.path, image: page?.creature?.image }
}))

const entranceLink = computed(() => {
  const e = props.dungeon.entrance
  return e ? { path: '/map', query: { x: e.x, y: e.y } } : null
})
const levelOnMap = computed(() => {
  const b = level.value.bounds
  return { path: '/map', query: { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2), z: 1 } }
})
</script>

<template>
  <div class="not-prose space-y-5">
    <!-- Where it is -->
    <div class="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
      <span class="flex items-center gap-1.5">
        <UIcon
          name="i-lucide-layers"
          class="size-4 text-primary"
        />
        <span class="font-semibold">{{ dungeon.levels.filter(l => !/entrance/i.test(l.name)).length }}</span>
        level{{ dungeon.levels.filter(l => !/entrance/i.test(l.name)).length === 1 ? '' : 's' }}
      </span>
      <ULink
        v-if="entranceLink"
        :to="entranceLink"
        class="flex items-center gap-1.5 hover:text-primary"
      >
        <UIcon
          name="i-lucide-map-pin"
          class="size-4 text-primary"
        />
        <span class="underline underline-offset-2">Entrance on the map</span>
        <span class="font-mono text-xs text-muted">{{ dungeon.entrance!.x }}, {{ dungeon.entrance!.y }}</span>
      </ULink>
      <span
        v-if="dungeon.closest_gate"
        class="flex items-center gap-1.5"
      >
        <UIcon
          name="i-lucide-circle-dot"
          class="size-4 text-primary"
        />
        Nearest gate: <span class="font-semibold">{{ dungeon.closest_gate }}</span>
      </span>
    </div>

    <!-- Levels -->
    <div
      role="tablist"
      aria-label="Levels"
      class="flex flex-wrap gap-1.5"
    >
      <UButton
        v-for="(l, i) in dungeon.levels"
        :key="l.name"
        role="tab"
        :aria-selected="i === levelIndex"
        :label="l.name"
        :icon="/entrance/i.test(l.name) ? 'i-lucide-door-open' : undefined"
        :color="i === levelIndex ? 'primary' : 'neutral'"
        :variant="i === levelIndex ? 'solid' : 'outline'"
        size="sm"
        @click="levelIndex = i"
      />
    </div>

    <div class="space-y-3">
      <div class="relative">
        <ClientOnly>
          <DungeonMap
            :bounds="level.bounds"
            :hide="level.hide"
            :points="level.points"
            :label="`${name}, ${level.name}`"
            class="h-[26rem] sm:h-[32rem]"
          />
          <template #fallback>
            <div class="h-[26rem] rounded-lg border border-default bg-black sm:h-[32rem]" />
          </template>
        </ClientOnly>
      </div>

      <p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        <span>Hover for coordinates.</span>
        <ULink
          :to="levelOnMap"
          class="ml-auto inline-flex items-center gap-1 underline underline-offset-2 hover:text-primary"
        >
          <UIcon
            name="i-lucide-map"
            class="size-3.5"
          />
          Open on the world map
        </ULink>
      </p>
    </div>

    <p
      v-if="level.description"
      class="text-sm"
    >
      {{ level.description }}
    </p>

    <!-- Creatures -->
    <section>
      <div class="mb-3 flex flex-wrap items-center gap-2">
        <h2 class="mr-auto text-lg font-bold text-highlighted">
          Creatures
        </h2>
        <UTooltip
          v-if="level.spawn?.length && level.spawn_source === 'stratics'"
          text="Copied from UO Stratics, which lists the official servers' Felucca spawn. In Mani Ylem's spawn was redone by hand, so this may be wrong."
        >
          <UBadge
            label="From Stratics, unverified"
            icon="i-lucide-circle-help"
            color="warning"
            variant="subtle"
          />
        </UTooltip>
        <UBadge
          v-else-if="level.spawn?.length && level.spawn_source === 'imy'"
          label="In Mani Ylem spawn"
          icon="i-lucide-badge-check"
          color="success"
          variant="subtle"
        />
      </div>

      <div
        v-if="creatures.length"
        class="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2.5"
      >
        <component
          :is="c.path ? NuxtLink : 'div'"
          v-for="c in creatures"
          :key="c.name"
          :to="c.path"
          class="group flex flex-col items-center gap-1.5 rounded-lg border border-default bg-elevated/40 p-2.5 text-center transition-colors"
          :class="c.path ? 'hover:border-primary hover:bg-elevated' : ''"
        >
          <div class="flex h-20 items-center justify-center">
            <SpriteImg
              v-if="c.image"
              :src="c.image"
              :alt="c.name"
              :box="80"
              lazy
            />
            <UIcon
              v-else
              name="i-lucide-skull"
              class="size-8 text-dimmed"
            />
          </div>
          <span
            class="text-sm font-medium"
            :class="c.path ? 'text-highlighted group-hover:text-primary' : 'text-muted'"
          >{{ c.name }}</span>
        </component>
      </div>
      <p
        v-else-if="level.spawn_source === 'imy'"
        class="text-sm text-muted"
      >
        Nothing spawns here.
      </p>
      <p
        v-else
        class="text-sm text-muted"
      >
        Nobody has written down what spawns here yet.
        <ULink
          :to="editUrl"
          target="_blank"
          class="underline underline-offset-2 hover:text-primary"
        >Add it</ULink> if you know.
      </p>
    </section>
  </div>
</template>
