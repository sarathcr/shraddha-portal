import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios'
import type {
  ApprovalStageDto,
  CancellationRequest,
  RequestDto,
} from '@/modules/request-management/types/request.types'

export const makeStage = (overrides: Partial<ApprovalStageDto> = {}): ApprovalStageDto => ({
  id: 'stage-1',
  sequence: 1,
  title: 'Committee President',
  approverUserId: 12,
  approverName: 'Committee President',
  approverEmail: 'president@shraddha.org',
  status: 'Active',
  ...overrides,
})

/** A request at Stage 2 of 3, as its current approver sees it. */
export const makeRequest = (overrides: Partial<RequestDto> = {}): RequestDto => ({
  id: '102',
  title: 'Stage 2 Request',
  descriptionHtml: '<p>Stage 2 Description</p>',
  createdBy: 'Alex Morgan',
  creatorEmail: 'user@shraddha.org',
  createdAt: '2026-10-18T11:00:00.000Z',
  status: 'Pending',
  currentStageSequence: 2,
  currentApproverName: 'HR Manager',
  currentApproverEmail: 'hr@shraddha.org',
  concernRecipient: null,
  cancellation: null,
  availableActions: ['Approve', 'Cancel', 'RaiseConcern'],
  stages: [
    makeStage({ status: 'Completed', comment: 'Looks good' }),
    makeStage({
      id: 'stage-2',
      sequence: 2,
      title: 'HR Review',
      approverUserId: 13,
      approverName: 'HR Manager',
      approverEmail: 'hr@shraddha.org',
    }),
    makeStage({
      id: 'stage-3',
      sequence: 3,
      title: 'Finance Clearance',
      approverUserId: 15,
      approverName: 'Finance Controller',
      approverEmail: 'finance@shraddha.org',
      status: 'Upcoming',
    }),
  ],
  history: [],
  ...overrides,
})

export const makeCancellation = (
  overrides: Partial<CancellationRequest> = {},
): CancellationRequest => ({
  id: 1,
  status: 'Pending',
  stageOrder: 2,
  stageName: 'HR Review',
  requestedByUserId: 13,
  requestedByName: 'HR Manager',
  requestedByEmail: 'hr@shraddha.org',
  reason: '<p>Sponsor withdrew</p>',
  requestedAt: '2026-11-26T09:30:00.000Z',
  reviewerUserId: 101,
  reviewerName: 'Alex Morgan',
  reviewerEmail: 'user@shraddha.org',
  reviewComment: null,
  reviewedAt: null,
  ...overrides,
})

export const makeHttpError = (status: number, message?: string): AxiosError => {
  const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig
  return new AxiosError('Request failed', AxiosError.ERR_BAD_REQUEST, config, undefined, {
    status,
    statusText: 'Error',
    headers: {},
    config,
    data: message ? { succeeded: false, message } : {},
  })
}

export const flushPromises = async (): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, 0))
}
