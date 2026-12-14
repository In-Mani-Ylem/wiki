<script setup lang="ts">
// Character planner: set the three stats within the 225-point stat cap, pick skills from the
// Skills section and set each from 0 to 100 within the 700-point skill cap, name the build and
// share it as a link. The build is kept in the page's address, for example
// ?name=Tamer&stats=str:100,dex:25,int:100&skills=animal-taming:100,animal-lore:100, so a copied
// link opens the same build. It is also kept in this browser's local storage, so opening the
// page without a build link brings back the last one. The skills are the pages in
// content/skills/.

const SKILL_CAP = 700
const SKILL_MAX = 100
const STAT_CAP = 225
const STAT_MAX = 100
const STAT_MIN = 10
const NAME_MAX = 60

const route = useRoute()
const router = useRouter()
const toast = useToast()

const { data: skillPages } = await useAsyncData('planner-skills', () =>
  queryCollection('content')
    .where('path', 'LIKE', '/skills/%')
    .select('path', 'title')
    .all(),
)

interface Skill { slug: string, name: string, path: string }
const skills = computed<Skill[]>(() =>
  (skillPages.value ?? [])
    .map(p => ({ slug: p.path.split('/').pop()!, name: p.title, path: p.path }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })),
)
const bySlug = computed(() => new Map(skills.value.map(s => [s.slug, s])))

interface Entry { slug: string, value: number }
const name = ref('')
const entries = ref<Entry[]>([])

const total = computed(() => entries.value.reduce((sum, e) => sum + e.value, 0))
const remaining = computed(() => SKILL_CAP - total.value)
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

/** The most a skill can be raised to without going over the cap. */
const maxFor = (e: Entry) => Math.min(SKILL_MAX, e.value + remaining.value)

// ── Stats ────────────────────────────────────────────────────────────
const STATS = [
  { key: 'str', name: 'Strength' },
  { key: 'dex', name: 'Dexterity' },
  { key: 'int', name: 'Intelligence' },
] as const
type StatKey = typeof STATS[number]['key']

const defaultStats = (): Record<StatKey, number> => ({ str: STAT_MIN, dex: STAT_MIN, int: STAT_MIN })
const stats = ref(defaultStats())

const statTotal = computed(() => STATS.reduce((sum, s) => sum + stats.value[s.key], 0))
const statRemaining = computed(() => STAT_CAP - statTotal.value)
const statsChanged = computed(() => STATS.some(s => stats.value[s.key] !== STAT_MIN))

/** The most a stat can be raised to without going over the cap. */
const statMaxFor = (key: StatKey) => Math.min(STAT_MAX, stats.value[key] + statRemaining.value)

function setStat(key: StatKey, value: number | number[] | null | undefined) {
  const n = Math.round(Number(Array.isArray(value) ? value[0] : value))
  const wanted = Number.isNaN(n) ? STAT_MIN : n
  stats.value[key] = clamp(wanted, STAT_MIN, statMaxFor(key))
  if (stats.value[key] !== wanted) redraws[`stat:${key}`] = (redraws[`stat:${key}`] ?? 0) + 1
}

// Bumped when a typed value is cut down to fit, so the number box redraws: it keeps showing
// what was typed when the cut value is the one it already had.
const redraws = reactive<Record<string, number>>({})

function setValue(e: Entry, value: number | number[] | null | undefined) {
  const n = Math.round(Number(Array.isArray(value) ? value[0] : value))
  const wanted = Number.isNaN(n) ? 0 : n
  e.value = clamp(wanted, 0, maxFor(e))
  if (e.value !== wanted) redraws[e.slug] = (redraws[e.slug] ?? 0) + 1
}

// ── Adding and removing skills ──────────────────────────────────────
const unpicked = computed(() => skills.value.filter(s => !entries.value.some(e => e.slug === s.slug)))
// The "Add a skill" menu always goes back to empty once a skill is picked.
const adding = ref<string>()

function addSkill(slug: string | undefined) {
  adding.value = undefined
  if (!slug || entries.value.some(e => e.slug === slug)) return
  entries.value.push({ slug, value: Math.min(SKILL_MAX, remaining.value) })
}

function removeSkill(slug: string) {
  entries.value = entries.value.filter(e => e.slug !== slug)
}

function startOver() {
  name.value = ''
  stats.value = defaultStats()
  entries.value = []
}

// ── The build in the address ────────────────────────────────────────
function buildQuery() {
  const trimmed = name.value.trim()
  return {
    ...(trimmed ? { name: trimmed } : {}),
    ...(statsChanged.value ? { stats: STATS.map(s => `${s.key}:${stats.value[s.key]}`).join(',') } : {}),
    ...(entries.value.length ? { skills: entries.value.map(e => `${e.slug}:${e.value}`).join(',') } : {}),
  }
}

/**
 * Loads a build in the address's form (stats and skills as "key:value,..."). Unknown stats and
 * skills are skipped and values kept within the caps.
 */
function loadBuild(rawName: unknown, rawStats: unknown, rawSkills: unknown) {
  name.value = typeof rawName === 'string' ? rawName.slice(0, NAME_MAX) : ''

  const nextStats = defaultStats()
  let statLeft = STAT_CAP - STAT_MIN * STATS.length
  const seen = new Set<StatKey>()
  for (const part of (typeof rawStats === 'string' ? rawStats : '').split(',')) {
    const [key, raw] = part.split(':')
    const stat = STATS.find(s => s.key === key)
    if (!stat || seen.has(stat.key)) continue
    seen.add(stat.key)
    const value = clamp(Math.round(Number(raw) || 0), STAT_MIN, Math.min(STAT_MAX, STAT_MIN + statLeft))
    statLeft -= value - STAT_MIN
    nextStats[stat.key] = value
  }
  stats.value = nextStats

  const list: Entry[] = []
  let left = SKILL_CAP
  for (const part of (typeof rawSkills === 'string' ? rawSkills : '').split(',')) {
    const [slug, raw] = part.split(':')
    if (!slug || !bySlug.value.has(slug) || list.some(e => e.slug === slug)) continue
    const value = clamp(Math.round(Number(raw) || 0), 0, Math.min(SKILL_MAX, left))
    left -= value
    list.push({ slug, value })
  }
  entries.value = list
}

const loadFromQuery = () => loadBuild(route.query.name, route.query.stats, route.query.skills)
const addressHasBuild = () => !!(route.query.name || route.query.stats || route.query.skills)

// The build is also kept in this browser's storage, so it is still there on the next visit.
const STORAGE_KEY = 'imy-wiki-character-planner'

function saveBuild() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(buildQuery()))
  }
  catch {
    // Storage can be unavailable (private browsing); the planner still works without it.
  }
}

function loadSavedBuild() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (saved && typeof saved === 'object') loadBuild(saved.name, saved.stats, saved.skills)
  }
  catch {
    // Ignore: start empty.
  }
}

const sameAsAddress = () => {
  const q = buildQuery()
  return (q.name ?? undefined) === (route.query.name ?? undefined)
    && (q.stats ?? undefined) === (route.query.stats ?? undefined)
    && (q.skills ?? undefined) === (route.query.skills ?? undefined)
}

// Changes are written to the address and storage shortly after they stop (a slider sends many
// while dragged).
let writeTimer: ReturnType<typeof setTimeout> | undefined
function scheduleWrite() {
  clearTimeout(writeTimer)
  writeTimer = setTimeout(() => {
    saveBuild()
    if (!sameAsAddress()) router.replace({ query: buildQuery() })
  }, 300)
}
watch([name, stats, entries], scheduleWrite, { deep: true })

// Opening another build link while on this page (or going back) loads that build. A plain link
// to the page (the sidebar's) keeps the current build and puts it back in the address.
watch(() => [route.query.name, route.query.stats, route.query.skills], () => {
  if (sameAsAddress()) return
  if (!addressHasBuild()) return scheduleWrite()
  clearTimeout(writeTimer)
  loadFromQuery()
})

// Read in the browser only: the page is built ahead of time without any build in its address.
// A build link wins; otherwise the build from the last visit comes back.
onMounted(() => (addressHasBuild() ? loadFromQuery() : loadSavedBuild()))
onBeforeUnmount(() => clearTimeout(writeTimer))

async function copyLink() {
  const href = new URL(router.resolve({ path: route.path, query: buildQuery() }).href, window.location.origin).href
  try {
    await navigator.clipboard.writeText(href)
    toast.add({ title: 'Link copied', icon: 'i-lucide-check', duration: 2000 })
  }
  catch {
    toast.add({ title: 'Could not copy', description: href, color: 'error' })
  }
}
</script>

<template>
  <div class="not-prose grid gap-5">
    <div class="grid gap-4 rounded-md border border-default bg-elevated/40 p-4">
      <UInput
        v-model="name"
        placeholder="Name this build"
        aria-label="Build name"
        :maxlength="NAME_MAX"
        size="xl"
        variant="none"
        icon="i-lucide-pencil"
        class="w-full"
        :ui="{ base: 'text-xl font-semibold text-highlighted' }"
      />

      <div class="grid gap-1.5">
        <div class="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
          <span>
            <span class="text-lg font-semibold text-highlighted tabular-nums">{{ statTotal }}</span>
            <span class="text-muted"> / {{ STAT_CAP }} stat points</span>
          </span>
          <span
            class="tabular-nums"
            :class="statRemaining ? 'text-muted' : 'font-medium text-primary'"
          >
            {{ statRemaining ? `${statRemaining} left` : 'Stat cap reached' }}
          </span>
        </div>
        <UProgress
          :model-value="statTotal"
          :max="STAT_CAP"
          size="sm"
          aria-label="Stat points used"
        />
      </div>

      <div class="grid gap-1.5">
        <div class="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
          <span>
            <span class="text-lg font-semibold text-highlighted tabular-nums">{{ total }}</span>
            <span class="text-muted"> / {{ SKILL_CAP }} skill points</span>
          </span>
          <span
            class="tabular-nums"
            :class="remaining ? 'text-muted' : 'font-medium text-primary'"
          >
            {{ remaining ? `${remaining} left` : 'Skill cap reached' }}
          </span>
        </div>
        <UProgress
          :model-value="total"
          :max="SKILL_CAP"
          size="sm"
          aria-label="Skill points used"
        />
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <div class="ml-auto flex gap-2">
          <UButton
            label="Copy link"
            icon="i-lucide-link"
            color="neutral"
            variant="outline"
            :disabled="!entries.length && !name.trim() && !statsChanged"
            @click="copyLink"
          />
          <UButton
            label="Start over"
            icon="i-lucide-rotate-ccw"
            color="neutral"
            variant="ghost"
            :disabled="!entries.length && !name && !statsChanged"
            @click="startOver"
          />
        </div>
      </div>
    </div>

    <!-- The three stats, always shown, each between the minimum and its cap. -->
    <div class="grid gap-2">
      <h3 class="px-2 text-sm font-semibold text-highlighted">
        Stats
      </h3>
      <ul class="grid gap-1">
        <li
          v-for="s in STATS"
          :key="s.key"
          class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-md px-2 py-1.5 hover:bg-elevated/40 sm:grid-cols-[11rem_minmax(0,1fr)_auto]"
        >
          <span class="truncate font-medium text-highlighted">{{ s.name }}</span>
          <USlider
            :model-value="stats[s.key]"
            :min="STAT_MIN"
            :max="STAT_MAX"
            :step="1"
            :aria-label="`${s.name} stat`"
            class="order-last col-span-full sm:order-none sm:col-span-1"
            @update:model-value="setStat(s.key, $event)"
          />
          <UInputNumber
            :key="redraws[`stat:${s.key}`] ?? 0"
            :model-value="stats[s.key]"
            :min="STAT_MIN"
            :max="STAT_MAX"
            :step="1"
            :aria-label="`${s.name} stat value`"
            size="sm"
            class="w-28"
            @update:model-value="setStat(s.key, $event)"
          />
        </li>
      </ul>
    </div>

    <!-- The build's skills, in the order they were added, with the menu for the next one under them. -->
    <div class="grid gap-2">
      <h3 class="px-2 text-sm font-semibold text-highlighted">
        Skills
      </h3>
      <ul
        v-if="entries.length"
        class="grid gap-1"
      >
        <li
          v-for="e in entries"
          :key="e.slug"
          class="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 gap-y-1 rounded-md px-2 py-1.5 hover:bg-elevated/40 sm:grid-cols-[11rem_minmax(0,1fr)_auto_auto]"
        >
          <NuxtLink
            :to="bySlug.get(e.slug)?.path"
            class="truncate font-medium text-highlighted hover:text-primary"
          >
            {{ bySlug.get(e.slug)?.name ?? e.slug }}
          </NuxtLink>
          <USlider
            :model-value="e.value"
            :min="0"
            :max="SKILL_MAX"
            :step="1"
            :aria-label="`${bySlug.get(e.slug)?.name} skill`"
            class="order-last col-span-full sm:order-none sm:col-span-1"
            @update:model-value="setValue(e, $event)"
          />
          <UInputNumber
            :key="redraws[e.slug] ?? 0"
            :model-value="e.value"
            :min="0"
            :max="SKILL_MAX"
            :step="1"
            :aria-label="`${bySlug.get(e.slug)?.name} skill value`"
            size="sm"
            class="w-28"
            @update:model-value="setValue(e, $event)"
          />
          <UButton
            icon="i-lucide-x"
            color="neutral"
            variant="ghost"
            size="sm"
            :aria-label="`Remove ${bySlug.get(e.slug)?.name}`"
            @click="removeSkill(e.slug)"
          />
        </li>
      </ul>

      <p
        v-else
        class="px-2 pt-2 text-muted"
      >
        No skills yet. Add one below to start the build.
      </p>

      <div class="px-2">
        <USelectMenu
          :model-value="adding"
          :items="unpicked"
          value-key="slug"
          label-key="name"
          placeholder="Add a skill…"
          icon="i-lucide-plus"
          :search-input="{ placeholder: 'Search skills…' }"
          :disabled="!unpicked.length"
          class="w-full sm:w-64"
          @update:model-value="addSkill"
        />
      </div>
    </div>
  </div>
</template>
