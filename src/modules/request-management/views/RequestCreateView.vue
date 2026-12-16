<script setup lang="ts">
import { computed } from 'vue'
import { AppButton, AppToast, DetailViewSkeleton, PageLayout } from '@/shared/components'
import RequestForm from '@/modules/request-management/components/RequestForm.vue'
import { useRequestCreate } from '@/modules/request-management/composables/useRequestCreate'

const { form, isSubmitting, onSubmit, onCancel } = useRequestCreate()
const { isReady, isFlowLoading, isLoadingTypes } = form
const isLoading = computed(() => isFlowLoading.value || isLoadingTypes.value)
</script>

<template>
  <PageLayout title="New Request">
    <AppToast />

    <DetailViewSkeleton v-if="isLoading" data-testid="request-create-loading" />

    <RequestForm v-else :form="form" :disabled="isSubmitting">
      <template #actions>
        <AppButton
          data-testid="cancel-request-btn"
          label="Cancel"
          variant="secondary"
          :disabled="isSubmitting"
          @click="onCancel"
        />
        <AppButton
          data-testid="submit-request-btn"
          label="Submit Request"
          icon="pi pi-send"
          variant="primary"
          :loading="isSubmitting"
          :disabled="isSubmitting || !isReady"
          @click="onSubmit"
        />
      </template>
    </RequestForm>
  </PageLayout>
</template>
