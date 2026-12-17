<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { AppDialog, AppFloatLabel, AppTextarea, DialogFooter } from '@/shared/components'

const MAX = 500

export type MarkVariant = 'paid' | 'not-paid'

/** Mark as Paid (waived, counts as paid) or Mark as Not Paid: a required comment (max 500) */
const props = withDefaults(
  defineProps<{
    variant?: MarkVariant
    /** The member being marked; null closes the dialog */
    memberName: string | null
    /** API error, shown below the field */
    error: string
    saving?: boolean
  }>(),
  { variant: 'paid', saving: false },
)

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'save', comment: string): void
}>()

const comment = ref('')
const fieldError = ref('')

watch(
  () => props.memberName,
  (name) => {
    if (name === null) return
    comment.value = ''
    fieldError.value = ''
  },
  { immediate: true },
)

const title = computed(() => (props.variant === 'paid' ? 'Mark as Paid' : 'Mark as Not Paid'))
const note = computed(() =>
  props.variant === 'paid'
    ? "Collected doesn't change; the member counts as paid."
    : "Collected doesn't change; the member counts as not paid.",
)

const visible = computed({
  get: () => props.memberName !== null,
  set: (value: boolean) => {
    if (!value) emit('close')
  },
})

const save = (): void => {
  const text = comment.value.trim()
  if (!text) fieldError.value = 'Comment is required.'
  else if (text.length > MAX) fieldError.value = 'Comment must be 500 characters or fewer.'
  else {
    fieldError.value = ''
    emit('save', text)
  }
}
</script>

<template>
  <AppDialog v-model:visible="visible" modal :header="title" :style="{ width: '30rem' }">
    <div class="flex flex-col gap-shr-md pt-shr-xs font-poppins">
      <p class="text-role-label text-neutral-text-secondary">
        Member: <span class="font-semibold text-neutral-text">{{ memberName }}</span
        >. {{ note }}
      </p>
      <div>
        <AppFloatLabel variant="on">
          <AppTextarea
            id="markPaidComment"
            v-model="comment"
            rows="4"
            class="w-full"
            :invalid="Boolean(fieldError || error)"
            data-testid="mark-paid-comment"
          />
          <label for="markPaidComment">Comment <span class="text-semantic-error">*</span></label>
        </AppFloatLabel>
        <div class="flex justify-between gap-shr-md">
          <small
            v-if="fieldError || error"
            class="text-semantic-error"
            data-testid="mark-paid-error"
          >
            {{ fieldError || error }}
          </small>
          <small class="ml-auto text-neutral-text-muted"
            >{{ comment.trim().length }} / {{ MAX }}</small
          >
        </div>
      </div>
    </div>
    <template #footer>
      <DialogFooter
        :saveLabel="title"
        :saveLoading="saving"
        @cancel="emit('close')"
        @submit="save"
      />
    </template>
  </AppDialog>
</template>
