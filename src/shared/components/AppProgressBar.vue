<script setup lang="ts">
import ProgressBar from 'primevue/progressbar'

defineOptions({ inheritAttrs: false })

// The percentage label is opt-in (`show-value`). `size="sm"` is a slim 8px track for compact panels.
withDefaults(
  defineProps<{
    value?: number | string
    mode?: 'determinate' | 'indeterminate'
    showValue?: boolean
    size?: 'sm' | 'md'
  }>(),
  { showValue: false, size: 'md' },
)
</script>

<template>
  <ProgressBar
    v-bind="$attrs"
    :class="`app-progress-bar--${size}`"
    :value="typeof value === 'string' ? Number(value) : value"
    :mode="mode"
    :showValue="showValue"
  >
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </ProgressBar>
</template>

<style scoped>
/* PrimeVue's unlayered theme CSS outranks utilities, so the slim size is set here */
:global(.p-progressbar.app-progress-bar--sm) {
  height: var(--spacing-shr-sm);
  border-radius: 9999px;
  background: var(--color-neutral-divider);
}

:global(.p-progressbar.app-progress-bar--sm .p-progressbar-value) {
  border-radius: 9999px;
  background: var(--color-semantic-success);
}
</style>
