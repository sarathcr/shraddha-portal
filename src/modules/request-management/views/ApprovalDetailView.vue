<script setup lang="ts">
import {
  AppAlert,
  AppButton,
  AppToast,
  DetailViewSkeleton,
  PageLayout,
  RichTextContent,
  SectionCard,
} from '@/shared/components'
import ApprovalHeaderCard from '@/modules/request-management/components/ApprovalHeaderCard.vue'
import ApprovalDecisionPanel from '@/modules/request-management/components/ApprovalDecisionPanel.vue'
import ApprovalRevokePanel from '@/modules/request-management/components/ApprovalRevokePanel.vue'
import ApprovalProgressPanel from '@/modules/request-management/components/ApprovalProgressPanel.vue'
import RequestHistoryCard from '@/modules/request-management/components/RequestHistoryCard.vue'
import FundTransferDetailsCard from '@/modules/request-management/components/FundTransferDetailsCard.vue'
import { useApprovalDetail } from '@/modules/request-management/composables/useApprovalDetail'

/** A Fund Transfer is approved or rejected, not cancelled */
const FUND_TRANSFER_LABELS = { approve: 'Approve Transfer', reject: 'Reject Transfer' }

const {
  request,
  loading,
  isSubmitting,
  error,
  approverCommentHtml,
  commentError,
  selectedConcernTarget,
  activeStage,
  availableActions,
  canDecide,
  canRevoke,
  isWorkflowConcluded,
  isConcernMode,
  latestConcernHistory,
  stageWithConcern,
  lastApprovedStage,
  concernAssigneeOptions,
  navigateBack,
  onApprove,
  onCancelWorkflow,
  onRaiseConcern,
  onRecontinueFlow,
  onRevokeApproval,
} = useApprovalDetail()

const handleCommentUpdate = (val: string): void => {
  approverCommentHtml.value = val
  commentError.value = null
}
</script>

<template>
  <div class="approval-detail-view flex w-full flex-col">
    <AppToast />

    <PageLayout
      title="Approval Details"
      subtitle="Review the request and record your decision."
      back-label="Back to Approvals"
      back-to="/approvals"
    >
      <!-- Loading State -->
      <DetailViewSkeleton v-if="loading" data-testid="approval-detail-loading" />

      <!-- Error State -->
      <AppAlert
        v-else-if="error || !request"
        tone="error"
        title="Approval Request Not Found"
        :message="error || 'The requested approval item could not be retrieved.'"
        data-testid="approval-detail-error"
      >
        <template #actions>
          <AppButton label="Go to Approvals" variant="primary" size="small" @click="navigateBack" />
        </template>
      </AppAlert>

      <!-- Content State: 70:30 on wide screens. The request reads on the left while the decision and
           progress stay in view on the right. Below xl the left column dissolves (`contents`)
           so the order becomes header, details, decision, progress, history. -->
      <div
        v-else
        class="grid grid-cols-1 gap-shr-lg xl:grid-cols-10 xl:items-start"
        data-testid="approval-detail-layout"
      >
        <div class="contents xl:col-span-7 xl:flex xl:min-w-0 xl:flex-col xl:gap-shr-lg">
          <!-- Basic details stay in view below the app header while the rest scrolls under them -->
          <div class="detail-sticky">
            <ApprovalHeaderCard
              :request="request"
              :active-stage="activeStage"
              :is-concern-mode="isConcernMode"
              :is-workflow-concluded="isWorkflowConcluded"
            />
          </div>

          <!-- A Fund Transfer shows its structured transfer instead of a description -->
          <FundTransferDetailsCard v-if="request.fundTransfer" :transfer="request.fundTransfer" />
          <!-- Read-only Request Content -->
          <SectionCard v-else title="Request Context & Details">
            <RichTextContent
              data-testid="approval-request-description"
              class="font-poppins text-shr-sm leading-normal text-neutral-text py-2"
              :content="request.descriptionHtml"
            />
          </SectionCard>

          <RequestHistoryCard class="order-last xl:order-none" :request="request" />
        </div>

        <!-- Sticks just below the sticky app header while the left column scrolls -->
        <aside
          class="flex min-w-0 flex-col gap-shr-lg xl:sticky xl:top-24 xl:col-span-3"
          aria-label="Approval decision and progress"
          data-testid="approval-detail-sidebar"
        >
          <!-- Decision Action Card -->
          <ApprovalDecisionPanel
            v-if="canDecide"
            :comment="approverCommentHtml"
            :comment-error="commentError"
            :is-concern-mode="isConcernMode"
            :latest-concern-history="latestConcernHistory"
            :concern-assignee-options="concernAssigneeOptions"
            :selected-concern-target="selectedConcernTarget"
            :is-submitting="isSubmitting"
            :available-actions="availableActions"
            :active-stage="activeStage ?? stageWithConcern"
            :total-stages="request.stages.length"
            :labels="request.fundTransfer ? FUND_TRANSFER_LABELS : undefined"
            @update:comment="handleCommentUpdate"
            @update:selected-concern-target="selectedConcernTarget = $event"
            @approve="onApprove"
            @cancel-workflow="onCancelWorkflow"
            @raise-concern="onRaiseConcern"
            @recontinue-flow="onRecontinueFlow"
          />

          <!-- Concluded & Revocation Option -->
          <ApprovalRevokePanel
            v-else-if="isWorkflowConcluded || canRevoke"
            :request="request"
            :last-approved-stage="lastApprovedStage"
            :is-submitting="isSubmitting"
            :can-revoke="canRevoke"
            @revoke="onRevokeApproval"
          />

          <ApprovalProgressPanel
            :stages="request.stages"
            :paused="request.cancellation?.status === 'Pending'"
            data-testid="approval-timeline"
          />
        </aside>
      </div>
    </PageLayout>
  </div>
</template>
