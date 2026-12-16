import type {
  ApiHistoryAction,
  FundTransferDetailsDto,
} from '@/modules/request-management/types/request.api.types'
import { isRichTextEmpty } from '@/modules/request-management/utils/richText'
import type { MockApprovalRecord, MockStageRecord } from './requestSeedData'

/** Types and helpers used by every part of the mock rule engine. */

export interface MockCaller {
  userId: number
  name: string
  email: string
  hasApproveReject: boolean
}

export class MockRuleError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export const hasText = (message?: string | null): boolean => !isRichTextEmpty(message)

export const currentStage = (record: MockApprovalRecord): MockStageRecord | undefined =>
  record.stages.find((s) => s.stageOrder === record.currentStageOrder)

/** A Fund Transfer request: the Treasurer only approves or rejects it */
export const isFundTransfer = (record: MockApprovalRecord): boolean => Boolean(record.fundTransfer)

type FundTransferDescriber = (record: MockApprovalRecord) => FundTransferDetailsDto | null
let describeFundTransferWith: FundTransferDescriber = () => null

/** Lets Fund Collection describe a Fund Transfer request's transfer, without an import cycle */
export const setFundTransferDescriber = (describer: FundTransferDescriber): void => {
  describeFundTransferWith = describer
}

export const describeFundTransfer = (record: MockApprovalRecord): FundTransferDetailsDto | null =>
  record.fundTransfer ? describeFundTransferWith(record) : null

type WorkflowListener = (record: MockApprovalRecord, caller: MockCaller) => void
const workflowListeners: WorkflowListener[] = []

/** Lets other mocks react to a workflow action, e.g. Fund Collection settling a transfer */
export const onWorkflowAction = (listener: WorkflowListener): void => {
  if (!workflowListeners.includes(listener)) workflowListeners.push(listener)
}

export const notifyWorkflowAction = (record: MockApprovalRecord, caller: MockCaller): void =>
  workflowListeners.forEach((listener) => listener(record, caller))

export const isCancellationPending = (record: MockApprovalRecord): boolean =>
  record.cancellation?.status === 'Pending'

export function appendHistory(
  record: MockApprovalRecord,
  stage: MockStageRecord,
  caller: MockCaller,
  action: ApiHistoryAction,
  message: string | null,
  actionDate: string,
): void {
  record.history.push({
    id: record.id * 10 + record.history.length + 1,
    stageOrder: stage.stageOrder,
    stageName: stage.stageName,
    performedByUserId: caller.userId,
    performedByName: caller.name,
    performedByEmail: caller.email,
    action,
    message,
    actionDate,
    performedByRoles: [{ id: 19, roleName: 'Normal User' }],
  })
}
