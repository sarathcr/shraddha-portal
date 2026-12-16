<script setup lang="ts">
import { AppBadge, AppFloatLabel, AppSelect } from '@/shared/components'
import type { CommitteeList } from '../types/event.types'
import { isCommitteeActive } from '../composables/useEventsListView'

const props = defineProps<{
  modelValue: string
  committees: CommitteeList[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  change: [value: unknown]
}>()

const getCommitteeById = (id: unknown): CommitteeList | undefined =>
  props.committees.find((committee) => committee.id === String(id ?? '')) ??
  props.committees.find((committee) => committee.id === props.modelValue)

const getCommitteeBadge = (status: unknown) => {
  const active = isCommitteeActive(status)
  return {
    value: active ? 'Active' : 'Inactive',
    tone: active ? ('success' as const) : ('neutral' as const),
  }
}

const onCommitteeUpdate = (value: unknown): void => {
  const nextId = String(value ?? '')
  emit('update:modelValue', nextId)
  emit('change', nextId)
}
</script>

<template>
  <AppFloatLabel
    variant="on"
    class="w-full min-w-0 max-w-full sm:w-64 sm:shrink-0"
    data-testid="event-committee-selector-field"
  >
    <AppSelect
      :key="`committee-${modelValue || 'none'}`"
      :model-value="modelValue"
      input-id="event-active-committee-filter"
      data-testid="event-committee-selector"
      :options="committees"
      optionLabel="name"
      optionValue="id"
      class="w-full max-w-full"
      @update:model-value="onCommitteeUpdate"
    >
      <template #value="slotProps">
        <div
          v-if="getCommitteeById(slotProps.value)"
          class="flex w-full min-w-0 items-center justify-between gap-2"
          data-testid="committee-selected-value"
        >
          <span class="min-w-0 truncate font-poppins text-role-label text-neutral-text">
            {{ getCommitteeById(slotProps.value)?.name }}
          </span>
          <AppBadge
            v-bind="getCommitteeBadge(getCommitteeById(slotProps.value)?.isActive)"
            size="sm"
            class="shrink-0"
            data-testid="committee-selected-badge"
          />
        </div>
      </template>
      <template #option="slotProps">
        <div
          v-if="slotProps.option"
          class="flex w-full min-w-0 items-center justify-between gap-3 py-1"
          :data-testid="`committee-option-${slotProps.option.id}`"
        >
          <span class="min-w-0 truncate font-poppins text-role-label text-neutral-text">
            {{ slotProps.option.name }}
          </span>
          <AppBadge
            v-bind="getCommitteeBadge(slotProps.option.isActive)"
            size="sm"
            class="shrink-0"
            :data-testid="`committee-option-badge-${slotProps.option.id}`"
          />
        </div>
      </template>
    </AppSelect>
    <label for="event-active-committee-filter">Committee</label>
  </AppFloatLabel>
</template>
