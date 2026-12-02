<script setup lang="ts">
// One level of the map's filter checkboxes (pages/map.vue). A category with more inside
// (NPCs → Vendors → Tinker) can be opened, and shows the next level as another MapFilterList.
defineProps<{ nodes: MapFilterNode[] }>()

/** The marker types shown on the map. */
const shown = defineModel<string[]>('shown', { required: true })
/** The ids of opened categories. */
const open = defineModel<string[]>('open', { required: true })

function setShown(types: string[], show: boolean) {
  const others = shown.value.filter(t => !types.includes(t))
  shown.value = show ? [...others, ...types] : others
}

function state(node: MapFilterNode): boolean | 'indeterminate' {
  const count = node.types.filter(t => shown.value.includes(t)).length
  return count === node.types.length ? true : count === 0 ? false : 'indeterminate'
}

function toggle(id: string) {
  open.value = open.value.includes(id) ? open.value.filter(o => o !== id) : [...open.value, id]
}
</script>

<template>
  <ul class="space-y-1.5">
    <li
      v-for="node in nodes"
      :key="node.id"
    >
      <div class="flex items-center justify-between gap-2">
        <UCheckbox
          :model-value="state(node)"
          :label="`${node.label} (${node.count})`"
          @update:model-value="value => setShown(node.types, value === true)"
        />
        <UButton
          v-if="node.children.length"
          :icon="open.includes(node.id) ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
          :aria-label="`${open.includes(node.id) ? 'Hide' : 'Show'} what is in ${node.label}`"
          :aria-expanded="open.includes(node.id)"
          size="xs"
          variant="ghost"
          color="neutral"
          @click="toggle(node.id)"
        />
      </div>
      <MapFilterList
        v-if="node.children.length && open.includes(node.id)"
        v-model:shown="shown"
        v-model:open="open"
        :nodes="node.children"
        class="mt-1.5 ml-6"
      />
    </li>
  </ul>
</template>
