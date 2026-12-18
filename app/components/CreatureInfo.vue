<script setup lang="ts">
// The generated part of a bestiary page: sprite, loot and carving.
// Data comes from the page's `creature` front matter (see content.config.ts).
type Creature = {
  data_source?: "servuo" | "edited";
  type: string;
  tags?: string[];
  rare_of?: string;
  slayers?: string[];
  bodies: number[];
  image: string;
  appearances?: string[];
  taming?: { min_skill: Value };
  gold?: { min: Value; max: Value };
  drops?: { item: string; count: Value; chance: Value }[];
  carried?: { item: string; amount?: string; sometimes?: boolean }[];
  carving?: { item: string; amount?: Value }[];
  treasure_map_level?: Value;
};
// Editors may write text instead of a number when unsure ("95?", "unknown"); it is shown as written.
type Value = number | string;

// `path` is the page's content path (/tools/bestiary/daemon), for the edit link.
const props = defineProps<{ creature: Creature; name: string; path: string }>();

const editUrl = computed(
  () =>
    `https://github.com/In-Mani-Ylem/wiki/edit/main/content${props.path}.md`,
);

// Rare versions: the creature this is a rare of, and the rares of this creature.
const slug = computed(() => props.path.split("/").pop()!);
const { data: bestiary } = useAsyncData("bestiary-rare-links", () =>
  queryCollection("content")
    .where("path", "LIKE", "/tools/bestiary/%")
    .select("path", "title", "creature")
    .all(),
);
const linkOf = (p: { path: string; title: string }) => ({ to: p.path, title: p.title });
const rareOf = computed(() => {
  const base = (bestiary.value ?? []).find(
    (p) => p.path.split("/").pop() === props.creature.rare_of,
  );
  return base ? linkOf(base) : null;
});
const rares = computed(() =>
  (bestiary.value ?? [])
    .filter((p) => p.creature?.rare_of === slug.value)
    .map(linkOf),
);

// The dungeon levels this creature spawns on, from the dungeon pages (app/utils/dungeons.ts).
const { data: dungeonPages } = useAsyncData("dungeon-spawns", () =>
  queryCollection("content")
    .where("path", "LIKE", `${DUNGEONS_PATH}/%`)
    .select("path", "title", "dungeon")
    .all(),
);
const foundIn = computed(() => {
  const spots = spawnIndex((dungeonPages.value ?? []) as { path: string; title: string; dungeon?: Dungeon | null }[]).get(slug.value) ?? [];
  // One entry per dungeon, with its levels.
  const byDungeon = new Map<string, { path: string; dungeon: string; levels: { name: string; index: number }[]; unverified: boolean }>();
  for (const s of spots) {
    const d = byDungeon.get(s.path) ?? { path: s.path, dungeon: s.dungeon, levels: [], unverified: false };
    d.levels.push({ name: s.level, index: s.levelIndex });
    if (s.source !== "imy") d.unverified = true;
    byDungeon.set(s.path, d);
  }
  return [...byDungeon.values()];
});

const fmtChance = (c: Value) =>
  typeof c === "string"
    ? c
    : c >= 100 ? "Always" : c < 0.1 ? "<0.1%" : `${c < 1 ? c : Math.round(c)}%`;
// "Any skill" only for a real number of 0 or below; text like "95?" is shown as written.
const anySkill = (s: Value) => typeof s === "number" && s <= 0;
const hasLoot = computed(
  () =>
    !!(
      props.creature.gold ||
      props.creature.drops?.length ||
      props.creature.carried?.length ||
      props.creature.treasure_map_level
    ),
);
</script>

<template>
  <div class="space-y-8">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-start">
      <div
        class="flex min-h-48 shrink-0 items-center justify-center rounded-lg border border-default bg-elevated/60 p-4 sm:w-56"
      >
        <SpriteImg
          :src="creature.image"
          :alt="`Sprite of ${name}`"
          :box="208"
          :max-scale="5"
        />
      </div>

      <div class="space-y-3 text-sm">
        <div class="flex flex-wrap items-center gap-2">
          <UBadge
            v-for="label in creatureLabels(creature)"
            :key="label"
            :label="label"
            color="primary"
            variant="subtle"
          />
          <UBadge
            v-if="creature.treasure_map_level"
            :label="`Treasure map level ${creature.treasure_map_level}`"
            color="neutral"
            variant="subtle"
            icon="i-lucide-map"
          />
        </div>
        <p v-if="rareOf" class="flex items-center gap-2">
          <UIcon name="i-lucide-sparkles" class="size-4 shrink-0 text-primary" />
          <span
            >A rare version of the
            <ULink
              :to="rareOf.to"
              class="font-semibold underline underline-offset-2 hover:text-primary"
              >{{ rareOf.title }}</ULink
            ></span
          >
        </p>
        <p v-if="rares.length" class="flex items-center gap-2">
          <UIcon name="i-lucide-sparkles" class="size-4 shrink-0 text-primary" />
          <span
            >Rare version{{ rares.length > 1 ? "s" : "" }}:
            <template v-for="(r, i) in rares" :key="r.to"
              >{{ i ? ", " : ""
              }}<ULink
                :to="r.to"
                class="font-semibold underline underline-offset-2 hover:text-primary"
                >{{ r.title }}</ULink
              ></template
            ></span
          >
        </p>
        <p v-if="creature.gold" class="flex items-center gap-2">
          <UIcon name="i-lucide-coins" class="size-4 text-primary" />
          <span
            ><span class="font-semibold"
              >{{ creature.gold.min }}–{{ creature.gold.max }}</span
            >
            gold</span
          >
        </p>
        <p v-if="creature.slayers?.length" class="flex items-center gap-2">
          <UIcon name="i-lucide-sword" class="size-4 shrink-0 text-primary" />
          <span
            >Vulnerable to
            <span class="font-semibold">{{
              creature.slayers.join(", ")
            }}</span>
            slayers</span
          >
        </p>
        <p v-if="creature.taming" class="flex items-center gap-2">
          <UIcon name="i-lucide-paw-print" class="size-4 text-primary" />
          <span v-if="!anySkill(creature.taming.min_skill)">
            Tameable at
            <span class="font-semibold">{{ creature.taming.min_skill }}</span
            >&nbsp;<ULink
              to="/skills/animal-taming"
              class="underline underline-offset-2 hover:text-primary"
              >Animal Taming</ULink
            >
          </span>
          <span v-else>
            Tameable with any
            <ULink
              to="/skills/animal-taming"
              class="underline underline-offset-2 hover:text-primary"
              >Animal Taming</ULink
            >
            skill
          </span>
        </p>
        <div v-if="foundIn.length" class="flex items-start gap-2">
          <UIcon name="i-lucide-castle" class="mt-0.5 size-4 shrink-0 text-primary" />
          <div class="flex flex-wrap items-center gap-1.5">
            <span>Found in</span>
            <span
              v-for="d in foundIn"
              :key="d.path"
              class="inline-flex flex-wrap items-center gap-x-1 rounded-md border border-default bg-elevated/60 px-2 py-0.5"
            >
              <ULink :to="d.path" class="font-semibold hover:text-primary">{{ d.dungeon }}</ULink>
              <template v-for="l in d.levels.filter(l => l.name !== d.dungeon)" :key="l.index">
                <ULink
                  :to="{ path: d.path, query: { level: levelParam(l.index) } }"
                  class="text-xs text-muted underline underline-offset-2 hover:text-primary"
                >{{ l.name.replace(/^Level /, "L") }}</ULink>
              </template>
              <UIcon
                v-if="d.unverified"
                name="i-lucide-circle-help"
                class="size-3.5 text-warning"
                title="Spawn copied from Stratics, not yet checked for In Mani Ylem"
              />
            </span>
          </div>
        </div>
        <div v-if="creature.appearances?.length" class="space-y-1">
          <p class="text-muted">Other looks</p>
          <div class="flex flex-wrap gap-2">
            <div
              v-for="src in creature.appearances"
              :key="src"
              class="flex size-20 items-center justify-center rounded-md border border-default bg-elevated/60 p-1"
            >
              <SpriteImg
                :src="src"
                :alt="`Another look of ${name}`"
                :box="72"
              />
            </div>
          </div>
        </div>
      </div>
    </div>

    <section v-if="hasLoot">
      <h2 class="mb-3 text-lg font-bold text-highlighted">Loot</h2>
      <table v-if="creature.drops?.length" class="w-full text-sm">
        <thead>
          <tr class="border-b border-default text-left text-muted">
            <th class="py-2 font-medium">Item</th>
            <th class="py-2 text-right font-medium">Up to</th>
            <th class="py-2 text-right font-medium">Chance</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="d in creature.drops"
            :key="d.item"
            class="border-b border-default/60"
          >
            <td class="py-2">
              {{ d.item }}
            </td>
            <td class="py-2 text-right tabular-nums">
              {{ d.count }}
            </td>
            <td class="py-2 text-right tabular-nums">
              {{ fmtChance(d.chance) }}
            </td>
          </tr>
        </tbody>
      </table>

      <div v-if="creature.carried?.length" class="mt-4 text-sm">
        <p class="mb-1 text-muted">Carries</p>
        <ul class="list-disc space-y-1 pl-5">
          <li v-for="c in creature.carried" :key="c.item">
            {{ c.item }}<span v-if="c.amount"> ({{ c.amount }})</span>
            <span v-if="c.sometimes" class="text-muted"> · sometimes</span>
          </li>
        </ul>
      </div>
    </section>

    <section v-if="creature.carving?.length">
      <h2 class="mb-3 text-lg font-bold text-highlighted">Carving</h2>
      <ul class="flex flex-wrap gap-2 text-sm">
        <li
          v-for="c in creature.carving"
          :key="c.item"
          class="rounded-md border border-default bg-elevated/60 px-3 py-1.5"
        >
          <span v-if="c.amount" class="font-semibold tabular-nums"
            >{{ c.amount }}&nbsp;</span
          >{{ c.item }}
        </li>
      </ul>
    </section>

    <p
      v-if="creature.data_source !== 'edited'"
      class="flex items-start gap-2 text-xs text-muted"
    >
      <UIcon name="i-lucide-info" class="mt-0.5 size-3.5 shrink-0" />
      <span>
        Loot, taming, carving and other data on this page are standard pre-AoS
        values taken from ServUO, and may differ on In Mani Ylem. If you know
        better,
        <ULink
          :to="editUrl"
          target="_blank"
          class="underline underline-offset-2 hover:text-primary"
          >edit the page</ULink
        >.
      </span>
    </p>
  </div>
</template>
