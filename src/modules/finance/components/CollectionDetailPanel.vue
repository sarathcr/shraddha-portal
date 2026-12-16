<template>
  <!-- Everything under a details page header, in one bordered surface panel (every state) -->
  <div
    class="flex flex-col gap-shr-lg rounded-shr-12 border border-neutral-border bg-neutral-surface p-shr-lg"
    data-testid="detail-panel"
  >
    <slot />
  </div>
</template>
