<template>
  <!-- The sidebar is part of the layout rather than the page, so it survives page changes and
       keeps its scroll position and opened groups. The page fills the centre column. -->
  <UContainer>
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
