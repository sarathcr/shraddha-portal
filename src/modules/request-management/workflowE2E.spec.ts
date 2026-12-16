import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import type { AxiosRequestConfig } from 'axios'
import { isMockHttpResponse, matchMockRoute } from '@/mocks/mockRegistry'
import {
  mockApproverUsers,
  resetMockRequests,
  setSimulatedCaller,
} from '@/mocks/fixtures/request.fixture'
import { makeHttpError } from '@/test/requestFactories'
import { approvalService } from './services/approvalService'
import { requestService } from './services/requestService'
import { useRequestStore } from './stores/requestStore'

/**
 * Runs the real store, services and mapper against the mock routes, the same path the Axios
 * interceptor takes in mock mode, covering each workflow from a user's point of view.
 */
vi.mock('@/shared/constants', () => {
  const send = async (url: string, method: string, body?: unknown) => {
    const result = await matchMockRoute(url, method, body)
    if (result === undefined) throw makeHttpError(404)
    if (!isMockHttpResponse(result)) return { data: result }
    if (result.status >= 400) {
      throw makeHttpError(result.status, (result.data as { message: string }).message)
    }
    return { data: result.data, status: result.status }
  }
  const approvalApi = {
    get: (url: string, _config?: AxiosRequestConfig) => send(url, 'get'),
    post: (url: string, body?: unknown) => send(url, 'post', body),
  }
  return { api: approvalApi, approvalApi }
})

const [PRESIDENT, HR, MANAGER, FINANCE] = mockApproverUsers as [
  (typeof mockApproverUsers)[0],
  (typeof mockApproverUsers)[0],
  (typeof mockApproverUsers)[0],
  (typeof mockApproverUsers)[0],
]

const asRequester = () => window.history.pushState({}, '', '/requests')
const asApprover = (user: (typeof mockApproverUsers)[0]) => {
  window.history.pushState({}, '', '/approvals')
  setSimulatedCaller(user)
}
const stageLabels = async (id: string) =>
  (await requestService.getRequestById(id)).stages.map((s) => s.status)

describe('Request and approval workflow (mock mode)', () => {
  beforeEach(() => {
    resetMockRequests()
    setActivePinia(createPinia())
    asApprover(PRESIDENT)
  })

  it('creates a request with the default flow, which appears in both lists', async () => {
    asRequester()
    const flow = await requestService.getDefaultFlow()
    const [finance] = await requestService.searchApprovers('finance@')

    const { id } = await requestService.createRequest({
      title: 'New Printer',
      descriptionHtml: '<p>Office printer</p>',
      requestTypeId: 2,
      stages: [
        {
          sequence: 1,
          title: flow!.stageName,
          approverUserId: flow!.president.userId,
          approverName: flow!.president.name,
          approverEmail: flow!.president.email,
        },
        {
          sequence: 2,
          title: finance!.department,
          approverUserId: finance!.userId,
          approverName: finance!.name,
          approverEmail: finance!.email,
        },
      ],
    })

    const mine = await requestService.getMyRequests({
      pageNumber: 1,
      pageSize: 10,
      filterMap: { search: 'printer' },
    })
    expect(mine.items[0]).toMatchObject({ id: String(id), status: 'Pending' })
    expect(await stageLabels(String(id))).toEqual(['Active', 'Upcoming'])

    asApprover(PRESIDENT)
    const assigned = await approvalService.getAssignedApprovals({
      pageNumber: 1,
      pageSize: 10,
      filterMap: { search: 'printer' },
    })
    expect(assigned.items.map((r) => r.id)).toEqual([String(id)])
  })

  it('takes a request through every stage to Approved', async () => {
    const store = useRequestStore()
    await approvalService.submitAction('101', { action: 'Approve', message: '<p>Yes</p>' })

    asApprover(HR)
    await approvalService.submitAction('101', { action: 'Approve' })

    asApprover(FINANCE)
    await store.loadRequest('101')
    expect(store.currentRequest?.availableActions).toEqual(['Approve', 'Cancel', 'RaiseConcern'])
    const done = await store.submitAction('101', { action: 'Approve' })

    expect(done.status).toBe('Approved')
    expect(done.stages.every((s) => s.status === 'Completed')).toBe(true)
    expect(done.availableActions).toEqual(['RevokeApproval'])
    expect(done.history.map((h) => h.action)).toEqual([
      'Submitted',
      'Approved',
      'Approved',
      'Approved',
    ])
  })

  it('cancels, resumes after a rejection, and cancels once the requester approves', async () => {
    const cancel = () =>
      approvalService.submitAction('102', { action: 'Cancel', message: '<p>Freeze</p>' })

    asApprover(HR)
    const requested = await cancel()
    expect(requested).toMatchObject({ status: 'Pending', availableActions: [] })
    expect(requested.cancellation?.status).toBe('Pending')
    await expect(approvalService.submitAction('102', { action: 'Approve' })).rejects.toMatchObject({
      response: { status: 422 },
    })

    asRequester()
    const seen = await requestService.getRequestById('102')
    expect(seen.availableActions).toEqual(['ApproveCancellation', 'RejectCancellation'])
    const rejected = await approvalService.submitAction('102', {
      action: 'RejectCancellation',
      message: '<p>Still needed</p>',
    })
    expect(rejected.cancellation?.status).toBe('Rejected')
    expect(await stageLabels('102')).toEqual(['Completed', 'Active', 'Upcoming'])

    asApprover(HR)
    await approvalService.submitAction('102', { action: 'Approve' })

    asApprover(MANAGER)
    await approvalService.submitAction('102', { action: 'Cancel', message: '<p>Again</p>' })

    asRequester()
    const cancelled = await approvalService.submitAction('102', {
      action: 'ApproveCancellation',
      message: '<p>Agreed</p>',
    })
    expect(cancelled.status).toBe('Cancelled')
    expect(cancelled.availableActions).toEqual([])
    expect(cancelled.cancellation?.status).toBe('Approved')
    expect(cancelled.stages.map((s) => s.status)).toEqual(['Completed', 'Completed', 'Cancelled'])
    expect(cancelled.history.map((h) => h.action)).toEqual([
      'Submitted',
      'Approved',
      'CancellationRequested',
      'CancellationRejected',
      'Approved',
      'CancellationRequested',
      'CancellationApproved',
    ])
  })

  it('routes a concern to the previous stage and resumes where it was raised', async () => {
    asApprover(HR)
    const raised = await approvalService.submitAction('102', {
      action: 'RaiseConcern',
      message: '<p>Budget code?</p>',
      targetStageOrder: 1,
    })
    expect(raised.status).toBe('ConcernRaised')
    expect(raised.stages.map((s) => s.status)).toEqual(['Active', 'ConcernRaised', 'Upcoming'])
    expect(raised.currentApproverName).toBe(PRESIDENT.name)

    asApprover(PRESIDENT)
    const resolved = await approvalService.submitAction('102', {
      action: 'ResolveConcern',
      message: '<p>Added</p>',
    })
    expect(resolved.status).toBe('Pending')
    expect(resolved.stages.map((s) => s.status)).toEqual(['Completed', 'Active', 'Upcoming'])
    expect(resolved.history.at(-1)?.action).toBe('ConcernResolved')
  })

  it('routes a Stage 1 concern to the requester, who resolves it on Request Details', async () => {
    const raised = await approvalService.submitAction('101', {
      action: 'RaiseConcern',
      message: '<p>Quotation?</p>',
      targetRequester: true,
    })
    expect(raised.concernRecipient?.isRequester).toBe(true)
    expect(raised.stages[0]?.status).toBe('ConcernRaised')

    asRequester()
    const seen = await requestService.getRequestById('101')
    expect(seen.availableActions).toEqual(['ResolveConcern'])

    const resolved = await approvalService.submitAction('101', {
      action: 'ResolveConcern',
      message: '<p>Attached</p>',
    })
    expect(resolved.status).toBe('Pending')
    expect(resolved.stages[0]?.status).toBe('Active')
  })

  it('lets only the final approver revoke, reopening the final stage', async () => {
    asApprover(HR)
    await expect(
      approvalService.submitAction('105', { action: 'RevokeApproval', message: '<p>No</p>' }),
    ).rejects.toMatchObject({ response: { status: 403 } })

    asApprover(FINANCE)
    const revoked = await approvalService.submitAction('105', {
      action: 'RevokeApproval',
      message: '<p>Renegotiated</p>',
    })
    expect(revoked.status).toBe('Pending')
    expect(revoked.stages.map((s) => s.status)).toEqual(['Completed', 'Completed', 'Active'])
    expect(revoked.availableActions).toEqual(['Approve', 'Cancel', 'RaiseConcern'])
  })

  it('isolates upcoming approvers from details and actions', async () => {
    asApprover(FINANCE)
    await expect(requestService.getRequestById('101')).rejects.toMatchObject({
      response: { status: 403 },
    })
    await expect(approvalService.submitAction('101', { action: 'Approve' })).rejects.toMatchObject({
      response: { status: 403 },
    })
  })

  it('persists state across navigation within the session', async () => {
    asApprover(MANAGER)
    await approvalService.submitAction('103', { action: 'Approve' })
    const list = await approvalService.getAssignedApprovals({
      pageNumber: 1,
      pageSize: 10,
      filterMap: { status: 'Pending' },
    })
    expect(list.items.map((r) => r.id)).not.toContain('103')
  })
})
