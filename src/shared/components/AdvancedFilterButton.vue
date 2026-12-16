<script setup lang="ts">
import { computed } from 'vue'
import AppButton from './AppButton.vue'
import AppBadge from './AppBadge.vue'
import { countActiveFilters } from '@/shared/composables/useAdvancedFilter'
import type { FilterFieldConfig, FilterValues } from '@/shared/types/advancedFilter.types'

const props = withDefaults(
  defineProps<{
    /** Same configuration passed to AdvancedFilter, used for defaults */
    fields: FilterFieldConfig[]
    /** Applied values (not the drawer draft) */
    modelValue: FilterValues
    label?: string
  }>(),
  { label: 'Filters' },
)

const emit = defineEmits<{
  (e: 'click', event: MouseEvent): void
}>()

const count = computed(() => countActiveFilters(props.fields, props.modelValue ?? {}))
const ariaLabel = computed(() =>
  count.value ? `${props.label}, ${count.value} active` : props.label,
)
</script>

<template>
  <AppButton
    variant="secondary"
    :aria-label="ariaLabel"
    data-testid="advanced-filter-button"
    @click="emit('click', $event)"
  >
    <i class="pi pi-filter" aria-hidden="true" />
    <span>{{ label }}</span>
    <AppBadge
      v-if="count"
      :value="String(count)"
      tone="brand"
      size="sm"
      aria-hidden="true"
      data-testid="advanced-filter-count"
    />
  </AppButton>
</template>
