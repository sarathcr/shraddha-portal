<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  AppDatePicker,
  AppDialog,
  AppFloatLabel,
  AppInputText,
  DialogFooter,
} from '@/shared/components'
import type { MemberAmountDialogMode } from '../composables/useMemberAmounts'

export interface MemberAmountValues {
  amount: number
  /** `YYYY-MM-DD` */
  paidOn: string
}

/** Add or edit a member's paid amount: amount `>= 0` with 2 decimals, paid date not in the future */
const props = defineProps<{
  mode: MemberAmountDialogMode | null
  memberName: string
  /** Prefills Amount (2 decimals): the due amount for monthly Add, the paid amount for Edit */
  defaultAmount: number | null
  initialPaidOn: string | null
  /** API error, shown below the fields */
  error: string
  saving?: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'save', values: MemberAmountValues): void
}>()

const amount = ref('')
const paidOn = ref<Date | null>(null)
const errors = ref<{ amount?: string; paidOn?: string }>({})

const toIsoDate = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const fromIsoDate = (value: string): Date => {
  const [year, month, day] = value.split('-').map(Number) as [number, number, number]
  return new Date(year, month - 1, day)
}
const today = (): Date => {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

watch(
  () => props.mode,
  (mode) => {
    if (!mode) return
    amount.value = props.defaultAmount === null ? '' : props.defaultAmount.toFixed(2)
    paidOn.value = props.initialPaidOn ? fromIsoDate(props.initialPaidOn) : today()
    errors.value = {}
  },
  { immediate: true },
)

const visible = computed({
  get: () => props.mode !== null,
  set: (value: boolean) => {
    if (!value) emit('close')
  },
})

const validate = (): boolean => {
  const next: typeof errors.value = {}
  const text = amount.value.trim()
  if (!text || !(Number(text) >= 0)) next.amount = 'Enter a valid amount of 0 or more.'
  else if (!/^\d+(\.\d{1,2})?$/.test(text)) next.amount = 'Use at most 2 decimals.'
  if (!paidOn.value) next.paidOn = 'Paid date is required.'
  else if (paidOn.value > today()) next.paidOn = 'Paid date cannot be in the future.'
  errors.value = next
  return Object.keys(next).length === 0
}

const save = (): void => {
  if (validate())
    emit('save', { amount: Number(amount.value.trim()), paidOn: toIsoDate(paidOn.value!) })
}
</script>

<template>
  <AppDialog
    v-model:visible="visible"
    modal
    :header="mode === 'edit' ? 'Edit Amount' : 'Add Amount'"
    :style="{ width: '28rem' }"
  >
    <div class="flex flex-col gap-shr-md pt-shr-xs font-poppins">
      <p class="text-role-label text-neutral-text-secondary">
        Member: <span class="font-semibold text-neutral-text">{{ memberName }}</span>
      </p>
      <div>
        <AppFloatLabel variant="on">
          <AppInputText
            id="memberAmount"
            v-model="amount"
            type="number"
            min="0"
            step="0.01"
            class="w-full"
            :invalid="Boolean(errors.amount)"
          />
          <label for="memberAmount">Paid Amount (₹)</label>
        </AppFloatLabel>
        <small v-if="errors.amount" class="text-semantic-error">{{ errors.amount }}</small>
      </div>
      <div>
        <AppFloatLabel variant="on">
          <AppDatePicker
            v-model="paidOn"
            inputId="memberPaidOn"
            :maxDate="today()"
            dateFormat="M d, yy"
            showIcon
            class="w-full"
            :invalid="Boolean(errors.paidOn)"
          />
          <label for="memberPaidOn">Paid On</label>
        </AppFloatLabel>
        <small v-if="errors.paidOn" class="text-semantic-error">{{ errors.paidOn }}</small>
      </div>
      <p v-if="error" class="text-role-label text-semantic-error" role="alert">{{ error }}</p>
    </div>
    <template #footer>
      <DialogFooter :saveLoading="saving" @cancel="emit('close')" @submit="save" />
    </template>
  </AppDialog>
</template>
