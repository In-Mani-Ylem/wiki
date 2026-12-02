<script setup lang="ts">
import { joinURL } from 'ufo'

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

// The boxes are the game's gem checkboxes (public/images/checkbox-*.png, 29×29), drawn by the
// .map-checkbox styles in assets/css/main.css. The images are passed in here so the site's
// base path is included.
const { app } = useRuntimeConfig()
const checkboxImages = {
  '--map-checkbox-on': `url(${joinURL(app.baseURL, 'images/checkbox-checked.png')})`,
  '--map-checkbox-off': `url(${joinURL(app.baseURL, 'images/checkbox-unchecked.png')})`,
}
const checkboxUi = {
  root: 'items-center',
  container: 'h-[29px]',
  base: 'map-checkbox relative size-[29px] overflow-visible rounded-none ring-0',
  // The image shows the tick, so Nuxt UI's own is not needed.
  indicator: 'hidden',
}
</script>

<template>
  <ul
    class="space-y-0.5"
    :style="checkboxImages"
  >
    <li
      v-for="node in nodes"
      :key="node.id"
    >
      <div class="flex items-center justify-between gap-2">
        <UCheckbox
          :model-value="state(node)"
          :label="`${node.label} (${node.count})`"
          :ui="checkboxUi"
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
        class="mt-0.5 ml-6"
      />
    </li>
  </ul>
</template>
