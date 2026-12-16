<script setup lang="ts">
/** A labelled amount in a fund group header, e.g. `Collected ₹1,000.00` */
withDefaults(defineProps<{ label: string; value: string; emphasis?: boolean }>(), {
  emphasis: false,
})
</script>

<template>
  <span class="flex min-w-20 flex-col items-start font-poppins">
    <span class="text-role-caption text-neutral-text-muted">{{ label }}</span>
    <span
      class="text-role-body tabular-nums"
      :class="emphasis ? 'font-semibold text-brand-primary' : 'font-medium text-neutral-text'"
      >{{ value }}</span
    >
  </span>
</template>
