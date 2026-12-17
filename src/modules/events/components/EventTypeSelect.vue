<script setup lang="ts">
import { computed } from 'vue'
import { AppBadge, AppSelect } from '@/shared/components'

interface EventTypeOption {
  id: string
  eventTypeName: string
  isCustom?: boolean
}

const props = defineProps<{
  modelValue?: string
  options: EventTypeOption[]
  invalid?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const selectedEventType = computed(() =>
  props.options.find((eventType) => eventType.id === String(props.modelValue ?? '')),
)

const badgeProps = (isCustom: boolean) => ({
  value: isCustom ? 'From Request' : 'Direct Creation',
  tone: isCustom ? ('brand' as const) : ('neutral' as const),
})
</script>

<template>
  <AppSelect
    id="eventTypeId"
    :modelValue="modelValue || null"
    required
    aria-required="true"
    :options="options"
    optionLabel="eventTypeName"
    optionValue="id"
    filter
    showClear
    appendTo="self"
    :pt="{ overlay: { style: { maxWidth: '100%', width: '100%' } } }"
    class="w-full"
    :class="{ '!border-red-500': invalid }"
    @update:modelValue="emit('update:modelValue', String($event ?? ''))"
  >
    <template #value>
      <div v-if="selectedEventType" class="flex w-full min-w-0 items-center justify-between gap-2">
        <span class="min-w-0 truncate">{{ selectedEventType.eventTypeName }}</span>
        <AppBadge
          v-bind="badgeProps(Boolean(selectedEventType.isCustom))"
          size="sm"
          class="shrink-0"
        />
      </div>
    </template>

    <template #option="slotProps">
      <div class="flex w-full min-w-0 items-center justify-between gap-3 py-1">
        <span class="min-w-0 truncate font-poppins text-role-label text-neutral-text">
          {{ slotProps.option.eventTypeName }}
        </span>
        <AppBadge
          v-bind="badgeProps(Boolean(slotProps.option.isCustom))"
          size="sm"
          class="shrink-0"
        />
      </div>
    </template>
  </AppSelect>
</template>
