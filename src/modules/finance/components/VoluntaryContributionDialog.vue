<script setup lang="ts">
import { ref } from 'vue'
import { AppDialog, DialogFooter } from '@/shared/components'
import VoluntaryContributionForm, {
  type VoluntaryContributionFormValues,
} from './VoluntaryContributionForm.vue'
import type { VoluntaryContributionDto } from '../types/fundCollection.types'

/** Add (no `contribution`) or Edit a voluntary contribution */
defineProps<{ contribution: VoluntaryContributionDto | null; saving?: boolean }>()

const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{ (e: 'submit', values: VoluntaryContributionFormValues): void }>()

const formRef = ref<InstanceType<typeof VoluntaryContributionForm> | null>(null)
defineExpose({
  setFieldErrors: (errors: Record<string, string>) => formRef.value?.setFieldErrors(errors),
})
</script>

<template>
  <AppDialog
    v-model:visible="visible"
    :header="contribution ? 'Edit Voluntary Contribution' : 'Add Voluntary Contribution'"
    :style="{ width: '36rem' }"
    modal
  >
    <VoluntaryContributionForm
      v-if="visible"
      ref="formRef"
      :initialData="contribution"
      @submit="emit('submit', $event)"
    />
    <template #footer>
      <DialogFooter
        :saveLabel="contribution ? 'Save' : 'Add'"
        :saveLoading="saving"
        @cancel="visible = false"
        @submit="formRef?.onSubmit()"
      />
    </template>
  </AppDialog>
</template>
