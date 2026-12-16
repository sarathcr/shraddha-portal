<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  AppButton,
  AppDialog,
  AppFloatLabel,
  AppInputText,
  DialogFooter,
} from '@/shared/components'
import { formatRupees } from '../utils/collectionDisplay'
import type { TransferValues } from '../composables/useTreasurerTransfer'
import type { FundGroupCollectionDto } from '../types/fundCollection.types'

const FILE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
const MAX_BYTES = 5 * 1024 * 1024
const FILE_MESSAGE = 'Upload a PNG, JPG, WEBP or PDF up to 5 MB.'

/** Transfer to Treasurer: the full collected amount (read-only) and a required screenshot */
const props = defineProps<{
  group: FundGroupCollectionDto | null
  /** API field errors, by field (`amount`, `screenshot`) */
  fieldErrors: Record<string, string>
  /** Other API error, shown below the fields */
  error: string
  saving?: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'submit', values: TransferValues): void
}>()

const screenshot = ref<File | null>(null)
const fileErrorText = ref<string>()
const fileInput = ref<HTMLInputElement | null>(null)

const amount = computed(() => props.group?.collectedAmount ?? 0)

watch(
  () => props.group,
  (group) => {
    if (!group) return
    screenshot.value = null
    fileErrorText.value = undefined
  },
  { immediate: true },
)

const visible = computed({
  get: () => props.group !== null,
  set: (value: boolean) => {
    if (!value) emit('close')
  },
})

const fileError = (file: File | null): string | undefined =>
  file && FILE_TYPES.includes(file.type) && file.size <= MAX_BYTES ? undefined : FILE_MESSAGE

const onFileChange = (event: Event): void => {
  const file = (event.target as HTMLInputElement).files?.[0] ?? null
  screenshot.value = file
  fileErrorText.value = fileError(file)
}

const submit = (): void => {
  fileErrorText.value = fileError(screenshot.value)
  if (fileErrorText.value) return
  emit('submit', { amount: amount.value, screenshot: screenshot.value! })
}

const shownFileError = computed(() => fileErrorText.value ?? props.fieldErrors.screenshot)
</script>

<template>
  <AppDialog
    v-model:visible="visible"
    modal
    :header="`Transfer to Treasurer – ${group?.fundGroupName ?? ''}`"
    :style="{ width: '30rem' }"
  >
    <div class="flex flex-col gap-shr-md pt-shr-xs font-poppins">
      <div>
        <AppFloatLabel variant="on">
          <AppInputText
            id="transferAmount"
            :modelValue="formatRupees(amount)"
            readonly
            class="w-full"
            data-testid="transfer-amount"
          />
          <label for="transferAmount">Amount</label>
        </AppFloatLabel>
        <small v-if="fieldErrors.amount" class="text-semantic-error">{{
          fieldErrors.amount
        }}</small>
      </div>
      <div class="flex flex-col gap-shr-xs">
        <span class="text-role-label font-medium text-neutral-text"
          >Transfer Screenshot <span class="text-semantic-error">*</span></span
        >
        <input
          ref="fileInput"
          type="file"
          accept="image/png,image/jpeg,image/webp,application/pdf"
          class="sr-only"
          aria-label="Choose the transfer screenshot"
          data-testid="transfer-file"
          @change="onFileChange"
        />
        <div class="flex min-w-0 items-center gap-shr-md">
          <AppButton
            :label="screenshot ? 'Change file' : 'Choose file'"
            icon="pi pi-upload"
            variant="secondary"
            size="small"
            @click="fileInput?.click()"
          />
          <span class="truncate text-role-caption text-neutral-text-secondary">
            {{ screenshot?.name ?? 'PNG, JPG, WEBP or PDF, up to 5 MB' }}
          </span>
        </div>
        <small v-if="shownFileError" class="text-semantic-error" data-testid="transfer-file-error">
          {{ shownFileError }}
        </small>
      </div>
      <p v-if="error" class="text-role-label text-semantic-error" role="alert">{{ error }}</p>
    </div>
    <template #footer>
      <DialogFooter
        saveLabel="Transfer"
        :saveLoading="saving"
        @cancel="emit('close')"
        @submit="submit"
      />
    </template>
  </AppDialog>
</template>
