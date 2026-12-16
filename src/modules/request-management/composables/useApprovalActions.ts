import type { Ref } from 'vue'
import type { ApprovalActionPayload } from '@/modules/request-management/types/request.api.types'
import type { RequestDto } from '@/modules/request-management/types/request.types'
import type { ConcernTargetOption } from '@/modules/request-management/components/ApprovalDecisionPanel.vue'
import type { useRequestStore } from '@/modules/request-management/stores/requestStore'
import { getApiErrorMessage, isStaleActionError } from '@/modules/request-management/utils/apiError'
import { isRichTextEmpty } from '@/modules/request-management/utils/richText'

type ToastSeverity = 'success' | 'info' | 'warn' | 'error'

interface ApprovalActionContext {
  request: Ref<RequestDto | null>
  isSubmitting: Ref<boolean>
  approverCommentHtml: Ref<string>
  commentError: Ref<string | null>
  selectedConcernTarget: Ref<ConcernTargetOption | null>
  concernAssigneeOptions: Ref<ConcernTargetOption[]>
  store: ReturnType<typeof useRequestStore>
  showToast: (sev: ToastSeverity, sum: string, det: string) => void
}

const isCommentEmpty = (ctx: ApprovalActionContext) =>
  isRichTextEmpty(ctx.approverCommentHtml.value)

/**
 * Runs an action against the API and resolves with the updated request, or `null` on failure. The
 * screen stays where it is and shows the response. A 403 or 422 means it is out of date, so the
 * API's message is shown and the details are reloaded.
 */
async function runAction(
  ctx: ApprovalActionContext,
  payload: ApprovalActionPayload,
  failureMessage: string,
): Promise<RequestDto | null> {
  const request = ctx.request.value
  if (!request) return null
  ctx.isSubmitting.value = true
  try {
    const updated = await ctx.store.submitAction(request.id, payload)
    ctx.approverCommentHtml.value = ''
    ctx.commentError.value = null
    return updated
  } catch (err) {
    console.error(failureMessage, err)
    ctx.showToast('error', 'Error', getApiErrorMessage(err, failureMessage))
    if (isStaleActionError(err)) await ctx.store.loadRequest(request.id)
    return null
  } finally {
    ctx.isSubmitting.value = false
  }
}

const canStart = (ctx: ApprovalActionContext): boolean => {
  if (!ctx.request.value || ctx.isSubmitting.value) return false
  ctx.commentError.value = null
  return true
}

const requireComment = (ctx: ApprovalActionContext, error: string): boolean => {
  if (!isCommentEmpty(ctx)) return true
  ctx.commentError.value = error
  return false
}

async function executeApprove(ctx: ApprovalActionContext): Promise<void> {
  if (!canStart(ctx)) return
  const message = ctx.approverCommentHtml.value.trim()
  const done = await runAction(
    ctx,
    { action: 'Approve', message: isCommentEmpty(ctx) ? undefined : message },
    'Failed to approve request. Please try again.',
  )
  if (!done) return
  ctx.showToast('success', 'Approved', 'Request approved successfully.')
}

/** The response decides the message: the API either asks the requester or cancels at once. */
function announceCancellation(ctx: ApprovalActionContext, updated: RequestDto): void {
  if (updated.cancellation?.status === 'Pending') {
    ctx.showToast('success', 'Request Sent', 'Cancellation request sent to the requester')
  } else if (updated.status === 'Cancelled') {
    ctx.showToast('warn', 'Cancelled', 'Request has been cancelled')
  }
}

/** `message` is the reason from the Cancel Request dialog */
async function executeCancel(ctx: ApprovalActionContext, message: string): Promise<void> {
  if (!canStart(ctx)) return
  if (isRichTextEmpty(message)) {
    ctx.commentError.value = 'A cancellation reason is required'
    return
  }
  const updated = await runAction(
    ctx,
    { action: 'Cancel', message: message.trim() },
    'Failed to cancel request. Please try again.',
  )
  if (updated) announceCancellation(ctx, updated)
}

const concernTargetFields = (
  target: ConcernTargetOption | null,
): Pick<ApprovalActionPayload, 'targetStageOrder' | 'targetRequester'> => {
  if (!target) return {}
  return target.isRequester ? { targetRequester: true } : { targetStageOrder: target.sequence }
}

const concernTargetLabel = (target: ConcernTargetOption | null): string => {
  if (!target) return 'selected recipient'
  return target.isRequester
    ? `Requester: ${target.approverName} (${target.approverEmail})`
    : `${target.title} (${target.approverEmail})`
}

/** `message` comes from the Raise a Concern dialog; without it the panel comment is used */
async function executeRaiseConcern(ctx: ApprovalActionContext, message?: string): Promise<void> {
  if (!canStart(ctx)) return
  const reason = message ?? ctx.approverCommentHtml.value
  if (isRichTextEmpty(reason)) {
    ctx.commentError.value = 'A concern reason is required'
    return
  }
  const target = ctx.selectedConcernTarget.value
  if (!target && ctx.concernAssigneeOptions.value.length > 0) {
    ctx.commentError.value = 'Please select a recipient stage from this flow'
    return
  }
  const done = await runAction(
    ctx,
    {
      action: 'RaiseConcern',
      message: reason.trim(),
      ...concernTargetFields(target),
    },
    'Failed to record concern. Please try again.',
  )
  if (!done) return
  ctx.showToast(
    'info',
    'Concern Raised',
    `Concern recorded. Request routed to ${concernTargetLabel(target)}.`,
  )
}

async function executeRecontinue(ctx: ApprovalActionContext): Promise<void> {
  const emptyError = 'Resolution comments are required to re-continue flow'
  if (!canStart(ctx) || !requireComment(ctx, emptyError)) return
  const done = await runAction(
    ctx,
    { action: 'ResolveConcern', message: ctx.approverCommentHtml.value.trim() },
    'Failed to re-continue flow. Please try again.',
  )
  if (!done) return
  ctx.showToast(
    'success',
    'Flow Resumed',
    'Concern addressed. Request returned to the active approval flow.',
  )
}

async function executeRevoke(ctx: ApprovalActionContext, reason: string): Promise<void> {
  if (!canStart(ctx)) return
  const done = await runAction(
    ctx,
    { action: 'RevokeApproval', message: reason },
    'Failed to revoke approval. Please try again.',
  )
  if (!done) return
  ctx.showToast(
    'warn',
    'Approval Revoked',
    'Approval revoked with reason recorded. Flow returned to pending.',
  )
}

export function useApprovalActions(ctx: ApprovalActionContext) {
  return {
    onApprove: () => executeApprove(ctx),
    onCancelWorkflow: (message: string) => executeCancel(ctx, message),
    onRaiseConcern: (message?: string) => executeRaiseConcern(ctx, message),
    onRecontinueFlow: () => executeRecontinue(ctx),
    onRevokeApproval: (reason: string) => executeRevoke(ctx, reason),
  }
}
