<script setup lang="ts">
// Meditation calculator: from a character's Intelligence and Meditation skill, estimates how much
// mana to have left when meditating. Use it on a page with ::meditation-calculator.
//
// It uses the players' rule of thumb (ideal mana deficit ≈ Meditation skill), not the server's own
// formula, which isn't known. So it gives one target and never draws a skill-gain window.

const INT_MIN = 10
const INT_MAX = 100
const SKILL_MAX = 100

const intelligence = ref(100)
const skill = ref(65)

interface Field { key: string, name: string, value: Ref<number>, min: number, max: number }
const fields: Field[] = [
  { key: 'int', name: 'Intelligence', value: intelligence, min: INT_MIN, max: INT_MAX },
  { key: 'skill', name: 'Meditation skill', value: skill, min: 0, max: SKILL_MAX },
]

// Bumped when a typed value is changed to fit, so the number box redraws (see CharacterPlanner.vue).
const redraws = reactive<Record<string, number>>({})

function setNumber({ key, value: target, min, max }: Field, value: number | number[] | null | undefined) {
  const raw = Array.isArray(value) ? value[0] : value
  const n = raw == null ? Number.NaN : Math.round(raw)
  // An emptied box goes back to the value it had.
  const next = Number.isNaN(n) ? target.value : Math.min(max, Math.max(min, n))
  target.value = next
  if (next !== raw) redraws[key] = (redraws[key] ?? 0) + 1
}

/** The number box only reports a value once it is left; this follows the typing. */
function onTyping({ value: target, min, max }: Field, event: Event) {
  const text = (event.target as HTMLInputElement).value.trim()
  if (!/^\d+$/.test(text)) return
  const n = Number(text)
  if (n >= min && n <= max) target.value = n
}

// Maximum mana is the character's Intelligence.
const maxMana = intelligence

const targetMana = computed(() => Math.max(0, maxMana.value - skill.value))

const manaTooLow = computed(() => skill.value > maxMana.value)
</script>

<template>
  <div class="not-prose my-5 grid gap-5 rounded-md border border-default bg-elevated/40 p-4">
    <div class="grid gap-5 md:grid-cols-2">
      <div
        v-for="f in fields"
        :key="f.key"
        class="grid gap-3"
      >
        <div class="flex items-center justify-between gap-3">
          <span class="font-medium text-highlighted">{{ f.name }}</span>
          <UInputNumber
            :key="redraws[f.key] ?? 0"
            :model-value="f.value.value"
            :min="f.min"
            :max="f.max"
            :step="1"
            :aria-label="`${f.name} value`"
            class="w-28 shrink-0"
            @input="onTyping(f, $event)"
            @update:model-value="setNumber(f, $event)"
          />
        </div>
        <USlider
          :model-value="f.value.value"
          :min="f.min"
          :max="f.max"
          :step="1"
          :aria-label="f.name"
          @update:model-value="setNumber(f, $event)"
        />
      </div>
    </div>

    <div>
      <div class="text-sm text-muted">
        Target remaining mana
      </div>
      <div class="text-3xl font-semibold text-highlighted tabular-nums">
        ≈ {{ targetMana }}<span class="text-lg font-normal text-muted"> / {{ maxMana }}</span>
      </div>
    </div>

    <UAlert
      v-if="manaTooLow"
      color="warning"
      variant="subtle"
      :ui="{ title: 'text-highlighted', description: 'text-default' }"
      icon="i-lucide-triangle-alert"
      title="Your Intelligence may be limiting your training"
      :description="`Your Meditation (${skill}) is higher than your maximum mana (${maxMana}), so you can't be missing enough mana to match it. Even at 0 mana, meditating may be too easy to train well.`"
    />

    <p class="text-sm text-muted">
      A training aid based on a rule of thumb, not the server's own formula. Treat the result as approximate.
    </p>
  </div>
</template>
