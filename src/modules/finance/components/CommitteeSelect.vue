<script setup lang="ts">
import { computed } from 'vue'
import AppSelect from '@/shared/components/AppSelect.vue'
import AppBadge from '@/shared/components/AppBadge.vue'
import AppSkeleton from '@/shared/components/AppSkeleton.vue'
import AppFloatLabel from '@/shared/components/AppFloatLabel.vue'
import type { FundCollectionCommitteeDto } from '../types/fundCollection.types'
import {
  committeePeriodLabel,
  committeeStatusLabel,
  committeeStatusTone,
} from '../utils/committeeDisplay'

const props = defineProps<{
  committees: FundCollectionCommitteeDto[]
  modelValue: string | null
  loading?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const selected = computed(
  () => props.committees.find((committee) => committee.id === props.modelValue) ?? null,
)

const asCommittee = (option: unknown): FundCollectionCommitteeDto =>
  option as FundCollectionCommitteeDto

const onUpdate = (value: unknown): void => {
  if (typeof value === 'string' && value) emit('update:modelValue', value)
}
</script>

<template>
  <!-- Floating label like the Events committee filter: inside when empty, above once chosen -->
  <div class="w-full font-poppins sm:w-96" data-testid="committee-select">
    <AppSkeleton
      v-if="loading && !committees.length"
      width="100%"
      height="2.5rem"
      data-testid="committee-select-skeleton"
    />
    <AppFloatLabel v-else variant="on" class="w-full">
      <AppSelect
        inputId="fund-committee-select"
        class="w-full"
        :modelValue="modelValue"
        :options="committees"
        optionLabel="year"
        optionValue="id"
        :loading="loading"
        @update:modelValue="onUpdate"
      >
        <template #value>
          <span v-if="selected" class="flex items-center gap-shr-sm" data-testid="committee-value">
            <span class="text-role-label font-semibold text-neutral-text">{{ selected.year }}</span>
            <span class="truncate text-role-caption text-neutral-text-muted">
              {{ committeePeriodLabel(selected) }}
            </span>
            <AppBadge
              size="sm"
              :tone="committeeStatusTone(selected)"
              :value="committeeStatusLabel(selected)"
            />
          </span>
        </template>
        <template #option="slotProps">
          <div
            class="flex w-full items-center justify-between gap-shr-md"
            data-testid="committee-option"
          >
            <div class="flex min-w-0 flex-col">
              <span class="text-role-label font-semibold text-neutral-text">
                {{ asCommittee(slotProps.option).year }}
              </span>
              <span class="text-role-caption text-neutral-text-muted">
                {{ committeePeriodLabel(asCommittee(slotProps.option)) }}
              </span>
            </div>
            <AppBadge
              size="sm"
              :tone="committeeStatusTone(asCommittee(slotProps.option))"
              :value="committeeStatusLabel(asCommittee(slotProps.option))"
            />
          </div>
        </template>
      </AppSelect>
      <label for="fund-committee-select">Committee Year</label>
    </AppFloatLabel>
  </div>
</template>
