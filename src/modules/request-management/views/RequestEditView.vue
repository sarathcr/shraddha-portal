<script setup lang="ts">
import { useRoute } from 'vue-router'
import { AppAlert, AppButton, AppToast, DetailViewSkeleton, PageLayout } from '@/shared/components'
import RequestForm from '@/modules/request-management/components/RequestForm.vue'
import { useRequestEdit } from '@/modules/request-management/composables/useRequestEdit'

const route = useRoute()
const {
  form,
  isPrefilled,
  flowNotice,
  typeWarning,
  isLoading,
  loadError,
  isSubmitting,
  canSave,
  detailsPath,
  onSubmit,
  onCancel,
  goToList,
} = useRequestEdit(String(route.params.id || ''))
</script>

<template>
  <PageLayout title="Edit Request" back-label="Back to Request Details" :back-to="detailsPath">
    <AppToast />

    <DetailViewSkeleton v-if="isLoading" data-testid="request-edit-loading" />

    <AppAlert
      v-else-if="loadError"
      tone="error"
      title="Unable to Edit Request"
      :message="loadError"
      data-testid="request-edit-error"
    >
      <template #actions>
        <AppButton label="Go to Requests" variant="primary" size="small" @click="goToList" />
      </template>
    </AppAlert>

    <template v-else>
      <AppAlert
        tone="warning"
        message="Saving your changes restarts the approval flow at Stage 1."
        data-testid="request-edit-restart-warning"
      />

      <RequestForm
        :form="form"
        :disabled="isSubmitting || !isPrefilled"
        :type-warning="typeWarning"
        :flow-notice="flowNotice"
      >
        <template #actions>
          <AppButton
            data-testid="cancel-edit-btn"
            label="Cancel"
            variant="secondary"
            :disabled="isSubmitting"
            @click="onCancel"
          />
          <AppButton
            data-testid="save-request-btn"
            label="Save Changes"
            icon="pi pi-save"
            variant="primary"
            :loading="isSubmitting"
            :disabled="isSubmitting || !canSave"
            @click="onSubmit"
          />
        </template>
      </RequestForm>
    </template>
  </PageLayout>
</template>
