<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import {
  AppAlert,
  AppButton,
  AppToast,
  ConfirmDialog,
  DetailViewSkeleton,
  PageLayout,
  RichTextContent,
  SectionCard,
} from '@/shared/components'
import ApprovalProgressPanel from '@/modules/request-management/components/ApprovalProgressPanel.vue'
import CancellationReviewPanel from '@/modules/request-management/components/CancellationReviewPanel.vue'
import RequestDeleteDialog from '@/modules/request-management/components/RequestDeleteDialog.vue'
import RequestHistoryCard from '@/modules/request-management/components/RequestHistoryCard.vue'
import RequestSummaryCard from '@/modules/request-management/components/RequestSummaryCard.vue'
import RequesterResolutionPanel from '@/modules/request-management/components/RequesterResolutionPanel.vue'
import { useCancellationReview } from '@/modules/request-management/composables/useCancellationReview'
import { useRequesterResolution } from '@/modules/request-management/composables/useRequesterResolution'
import { useRequestRowActions } from '@/modules/request-management/composables/useRequestRowActions'
import { useRequestStore } from '@/modules/request-management/stores/requestStore'

const route = useRoute()
const router = useRouter()
const store = useRequestStore()
const { currentRequest: request, currentLoading: loading, currentError: error } = storeToRefs(store)

const requestId = computed((): string => String(route.params.id || ''))

onMounted(() => {
  if (requestId.value) void store.openRequest(requestId.value)
})

const {
  canResolve: canResolveConcern,
  latestConcern: latestConcernHistory,
  commentHtml: resolutionCommentHtml,
  error: resolutionError,
  isSubmitting,
  setComment: setResolutionComment,
  recontinue: onRecontinueFlow,
} = useRequesterResolution(request)

const {
  reviewable: cancellationToReview,
  comment: cancellationComment,
  commentError: cancellationError,
  submitting: cancellationSubmitting,
  awaitingConfirmation,
  dialog: reviewDialog,
  setComment: setCancellationComment,
  review: reviewCancellation,
  confirm: confirmReview,
  dismiss: dismissReview,
} = useCancellationReview(request)

const navigateBack = async (): Promise<void> => {
  await router.push('/requests')
}

const {
  pendingDelete,
  isDeleting,
  confirmDelete,
  dismissDelete,
  showsEdit,
  showsDelete,
  editRequest,
  deleteRequest,
} = useRequestRowActions({
  onDeleted: navigateBack,
  onStale: () => store.loadRequest(requestId.value),
})
// A deleted request leaves the store before the list opens, which must not read as an error
const isBusy = computed((): boolean => loading.value || (isDeleting.value && !request.value))
</script>

<template>
  <div class="request-detail-view flex w-full flex-col">
    <AppToast />

    <PageLayout
      title="Request Details"
      subtitle="View request information, approval progress and history."
      back-label="Back to Requests"
      back-to="/requests"
    >
      <template v-if="request && !loading && !error" #actions>
        <AppButton
          v-if="showsEdit(request) && request.status !== 'Cancelled'"
          data-testid="edit-request-btn"
          label="Edit"
          icon="pi pi-pencil"
          variant="secondary"
          size="small"
          @click="editRequest(request)"
        />
        <AppButton
          v-if="showsDelete(request)"
          data-testid="delete-request-btn"
          label="Delete"
          icon="pi pi-trash"
          variant="danger"
          size="small"
          @click="deleteRequest(request)"
        />
      </template>

      <!-- Loading State -->
      <DetailViewSkeleton v-if="isBusy" data-testid="request-detail-loading" />

      <!-- Error State -->
      <AppAlert
        v-else-if="error || !request"
        tone="error"
        title="Request Not Found"
        :message="error || 'The requested item could not be retrieved.'"
        data-testid="request-detail-error"
      >
        <template #actions>
          <AppButton label="Go to Requests" variant="primary" size="small" @click="navigateBack" />
        </template>
      </AppAlert>

      <!-- Content State: 70:30 on wide screens, like the approval screen. The request reads on the
           left while the concern response and progress stay in view on the right. Below xl the
           left column dissolves (`contents`) so the order becomes header, description, response,
           progress, history. -->
      <div
        v-else
        class="grid grid-cols-1 gap-shr-lg xl:grid-cols-10 xl:items-start"
        data-testid="request-detail-layout"
      >
        <div class="contents xl:col-span-7 xl:flex xl:min-w-0 xl:flex-col xl:gap-shr-lg">
          <!-- Basic details stay in view below the app header while the rest scrolls under them -->
          <div class="detail-sticky">
            <RequestSummaryCard :request="request" />
          </div>

          <!-- Request Description Card -->
          <SectionCard title="Request Description">
            <RichTextContent
              data-testid="request-description-content"
              class="font-poppins text-shr-sm leading-normal text-neutral-text py-2"
              :content="request.descriptionHtml"
            />
          </SectionCard>

          <RequestHistoryCard class="order-last xl:order-none" :request="request" />
        </div>

        <!-- Sticks just below the sticky app header while the left column scrolls -->
        <aside
          class="flex min-w-0 flex-col gap-shr-lg xl:sticky xl:top-24 xl:col-span-3"
          aria-label="Your response and approval progress"
          data-testid="request-detail-sidebar"
        >
          <RequesterResolutionPanel
            v-if="canResolveConcern"
            :latest-concern-history="latestConcernHistory"
            :model-value="resolutionCommentHtml"
            :resolution-error="resolutionError"
            :is-submitting="isSubmitting"
            @update:model-value="setResolutionComment"
            @recontinue-flow="onRecontinueFlow"
          />

          <CancellationReviewPanel
            v-if="cancellationToReview"
            :cancellation="cancellationToReview"
            :available-actions="request.availableActions"
            :comment="cancellationComment"
            :comment-error="cancellationError"
            :submitting="cancellationSubmitting"
            @update:comment="setCancellationComment"
            @review="reviewCancellation"
          />

          <ApprovalProgressPanel
            :stages="request.stages"
            :paused="request.cancellation?.status === 'Pending'"
            data-testid="request-approval-timeline"
          />
        </aside>
      </div>
    </PageLayout>

    <ConfirmDialog
      :visible="!!awaitingConfirmation"
      :title="reviewDialog.title"
      :message="reviewDialog.message"
      confirm-label="Submit"
      :confirm-variant="reviewDialog.variant"
      cancel-label="Cancel"
      icon-class="text-semantic-warning text-shr-3xl"
      @confirm="confirmReview"
      @cancel="dismissReview"
    />

    <RequestDeleteDialog
      :request="pendingDelete"
      :loading="isDeleting"
      @confirm="confirmDelete"
      @cancel="dismissDelete"
    />
  </div>
</template>
