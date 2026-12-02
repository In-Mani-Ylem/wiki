<script setup lang="ts">
import { joinURL } from 'ufo'

const { app } = useRuntimeConfig()
const castle = joinURL(app.baseURL, 'images/castle-bg.png')
</script>

<template>
  <!-- The sidebar is part of the layout rather than the page, so it survives page changes and
       keeps its scroll position and opened groups. The page fills the centre column. -->
  <UContainer>
    <!-- Decoration: a castle fixed in the lower-right corner, behind everything. Only on wide
         screens, where that corner is beside the text rather than under it. -->
    <img
      :src="castle"
      alt=""
      width="304"
      height="259"
      class="pointer-events-none fixed right-0 bottom-0 -z-10 hidden opacity-50 select-none lg:block"
    >

    <UPage>
      <template #left>
        <UPageAside>
          <WikiSidebar />
        </UPageAside>
      </template>

      <slot />
    </UPage>
  </UContainer>
</template>
