<script setup lang="ts">
import type { ColumnDef } from '@/shared/types/baseTable.types'
import AppBadge, { type BadgeTone } from './AppBadge.vue'
import AppToggleSwitch from './AppToggleSwitch.vue'
import TruncatedText from './TruncatedText.vue'

defineProps<{
  col: ColumnDef
  value: unknown
}>()

const getStatusTone = (value: unknown): BadgeTone => {
  if (value === 'Active' || value === 'Completed' || value === 'Approved') return 'success'
  if (value === 'Cancelled') return 'danger'
  return 'warning'
}
</script>

<template>
  <TruncatedText
    v-if="col.type === 'text' || !col.type"
    :text="value as string"
    class="text-shr-xs sm:text-shr-sm text-neutral-text font-medium font-poppins"
  />
  <AppBadge
    v-else-if="col.type === 'status'"
    :value="value as string"
    :tone="getStatusTone(value)"
    size="sm"
  />
  <span
    v-else-if="col.type === 'date'"
    class="text-shr-xs text-neutral-text-secondary font-poppins"
  >
    {{ value }}
  </span>
  <AppToggleSwitch v-else-if="col.type === 'toggle'" :modelValue="value as boolean" disabled />
</template>
