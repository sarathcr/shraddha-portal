import { beforeEach, describe, expect, it } from 'vitest'
import type {
  ApprovalRequestDetailsDto,
  AssignedApprovalListDto,
  MyRequestListDto,
} from '@/modules/request-management/types/request.api.types'
import {
  createRequest,
  deleteRequest,
  getAssignedPage,
  getDefaultFlow,
  getMyRequestsPage,
  getPendingPage,
  getRequestDetails,
  getSimulatedApprover,
  initialRequests,
  mockApproverUsers,
  mockRequester,
  resetMockRequests,
  resolveMockCaller,
  searchEligibleApprovers,
  setSimulatedCaller,
  submitWorkflowAction,
  updateRequest,
  type MockCaller,
} from './request.fixture'
import { findRequestType } from './requestType.fixture'

const REQUESTER: MockCaller = { ...mockRequester, hasApproveReject: false }
const approver = (userId: number): MockCaller => ({
  userId,
  name: 'Approver',
  email: 'approver@shraddha.org',
  hasApproveReject: true,
})
const PRESIDENT = approver(12)
const HR = approver(13)
const FINANCE = approver(15)
const FIRST_PAGE = { pagination: { pageNumber: 1, pageSize: 10 }, filterMap: {} }

const body = <T>(result: { data: unknown }) => result.data as { data: T; totalRecords: number }

const details = (id: number, caller: MockCaller) =>
  body<ApprovalRequestDetailsDto>(getRequestDetails(id, caller)).data

describe('request fixtures', () => {
  beforeEach(() => {
    resetMockRequests()
  })

  it('seeds the workflow states, the card edge cases and a cancellation to review', () => {
    expect(initialRequests.map((r) => [r.id, r.status, r.currentStageOrder])).toEqual([
      [101, 'Pending', 1],
      [102, 'Pending', 2],
      [103, 'Pending', 3],
      [104, 'ConcernRaised', 1],
      [105, 'Approved', 3],
      [106, 'Cancelled', 2],
      [107, 'Pending', 1],
      [108, 'Pending', 1],
      [109, 'Pending', 2],
      [110, 'Pending', 1],
    ])
  })

  it('seeds a long-content request and an empty-description request for the card views', () => {
    const long = initialRequests.find((r) => r.id === 107)!
    const empty = initialRequests.find((r) => r.id === 108)!
    expect(long.title.length).toBeGreaterThan(150)
    expect(long.description.length).toBeGreaterThan(500)
    expect(empty.description).toBe('')
  })

  it('details conform to the ApprovalRequestDetailsDto contract', () => {
    const dto = details(104, PRESIDENT)
    expect(Object.keys(dto).sort()).toEqual(
      [
        'id',
        'title',
        'description',
        'status',
        'currentStageOrder',
        'createdByUserId',
        'createdByName',
        'createdByEmail',
        'createdAt',
        'completedAt',
        'concernRecipient',
        'cancellation',
        'availableActions',
        'stages',
        'history',
        'requestTypeId',
        'canEdit',
        'canDelete',
      ].sort(),
    )
    expect(Object.keys(dto.stages[0]!).sort()).toEqual(
      [
        'stageOrder',
        'stageName',
        'approverUserId',
        'approverName',
        'approverEmail',
        'status',
        'isCurrent',
        'actionDate',
        'actionMessage',
      ].sort(),
    )
    expect(Object.keys(dto.history[0]!).sort()).toEqual(
      [
        'id',
        'stageOrder',
        'stageName',
        'performedByUserId',
        'performedByName',
        'performedByEmail',
        'action',
        'message',
        'actionDate',
        'performedByRoles',
      ].sort(),
    )
    expect(dto.concernRecipient).toEqual({
      userId: 12,
      name: 'Committee President',
      email: 'president@shraddha.org',
      isRequester: false,
    })
    expect(dto.availableActions).toEqual(['ResolveConcern', 'Cancel'])
  })

  it('marks an approved stage receiving a concern as current', () => {
    const stages = details(104, PRESIDENT).stages
    expect(stages[0]).toMatchObject({ status: 'Approved', isCurrent: true })
    expect(stages[1]).toMatchObject({ status: 'ConcernRaised', isCurrent: false })
  })

  it('has no current stage when a concern is routed to the requester', () => {
    submitWorkflowAction(101, { action: 'RaiseConcern', message: 'Why?' }, PRESIDENT)
    const dto = details(101, REQUESTER)
    expect(dto.stages.some((s) => s.isCurrent)).toBe(false)
    expect(dto.concernRecipient).toMatchObject({ isRequester: true, userId: mockRequester.userId })
  })

  it('has no current stage on concluded requests', () => {
    expect(details(105, FINANCE).stages.some((s) => s.isCurrent)).toBe(false)
    expect(details(106, HR).stages.some((s) => s.isCurrent)).toBe(false)
  })

  it('returns 403 for upcoming or unrelated callers and 404 for a missing request', () => {
    expect(getRequestDetails(101, FINANCE).status).toBe(403)
    expect(getRequestDetails(101, approver(99)).status).toBe(403)
    const missing = getRequestDetails(999, HR)
    expect(missing.status).toBe(404)
    expect(missing.data).toMatchObject({ succeeded: false })
  })

  it('my-requests rows conform to MyRequestListDto, only for the creator', () => {
    const { data, totalRecords } = body<MyRequestListDto[]>(
      getMyRequestsPage(FIRST_PAGE, REQUESTER),
    )
    expect(totalRecords).toBe(10)
    expect(Object.keys(data[0]!).sort()).toEqual(
      [
        'id',
        'title',
        'descriptionPreview',
        'createdByName',
        'createdByEmail',
        'createdAt',
        'status',
        'currentStageOrder',
        'currentStageName',
        'currentApproverName',
        'currentApproverEmail',
        'canEdit',
        'canDelete',
      ].sort(),
    )
    expect(body<unknown[]>(getMyRequestsPage(FIRST_PAGE, HR)).totalRecords).toBe(0)
  })

  it('paginates and applies search and status filters', () => {
    const page2 = body<MyRequestListDto[]>(
      getMyRequestsPage({ pagination: { pageNumber: 2, pageSize: 4 }, filterMap: {} }, REQUESTER),
    )
    expect(page2.data).toHaveLength(4)
    expect(page2.totalRecords).toBe(10)

    const filtered = body<MyRequestListDto[]>(
      getMyRequestsPage(
        { ...FIRST_PAGE, filterMap: { search: 'laptop', status: 'Pending' } },
        REQUESTER,
      ),
    )
    expect(filtered.data.map((r) => r.id)).toEqual([102])
  })

  it('assigned rows conform to the DTO and include active and completed work', () => {
    const { data } = body<AssignedApprovalListDto[]>(getAssignedPage(FIRST_PAGE, HR))
    expect(Object.keys(data[0]!).sort()).toEqual(
      [
        'id',
        'title',
        'descriptionPreview',
        'requestByName',
        'requestByEmail',
        'submittedDate',
        'status',
        'stageOrder',
        'stageName',
      ].sort(),
    )
    // 101 is at Stage 1, before HR's stage. 103 and 105 are done, 104 raised by HR, 106 cancelled by HR
    expect(data.map((r) => r.id).sort()).toEqual([102, 103, 104, 105, 106])
  })

  it('reports the current stage on open assigned rows and the own stage on concluded ones', () => {
    const { data } = body<AssignedApprovalListDto[]>(getAssignedPage(FIRST_PAGE, PRESIDENT))
    const stageOf = (id: number) => data.find((r) => r.id === id)?.stageOrder
    expect(stageOf(103)).toBe(3)
    expect(stageOf(105)).toBe(1)
  })

  it('excludes upcoming and cancelled-before-reached requests from assigned', () => {
    const director = approver(16) // Assigned to Stage 3 of 106, cancelled at Stage 2
    expect(body<unknown[]>(getAssignedPage(FIRST_PAGE, director)).totalRecords).toBe(0)
  })

  it('filters assigned by requester', () => {
    const page = (requestedBy: string) =>
      body<unknown[]>(getAssignedPage({ ...FIRST_PAGE, filterMap: { requestedBy } }, HR))
        .totalRecords
    expect(page('Alex Morgan')).toBe(5)
    expect(page('Someone Else')).toBe(0)
  })

  it('pending holds requests waiting on the caller, including concerns routed to them', () => {
    const ids = (caller: MockCaller) =>
      body<AssignedApprovalListDto[]>(getPendingPage(FIRST_PAGE, caller)).data.map((r) => r.id)
    expect(ids(HR)).toEqual([102])
    expect(ids(PRESIDENT).sort()).toEqual([101, 104, 107, 108, 110])
    expect(ids(FINANCE)).toEqual([])
  })

  it('persists action results across reads', () => {
    expect(submitWorkflowAction(102, { action: 'Approve' }, HR).status).toBe(200)
    expect(details(102, HR).currentStageOrder).toBe(3)
  })

  it('returns the updated details from an action, and errors in the API shape', () => {
    const ok = submitWorkflowAction(102, { action: 'Cancel', message: 'Stop' }, HR)
    expect((ok.data as { data: ApprovalRequestDetailsDto }).data).toMatchObject({
      status: 'Pending',
      cancellation: { status: 'Pending', reason: 'Stop' },
    })

    const forbidden = submitWorkflowAction(101, { action: 'Approve' }, HR)
    expect(forbidden.status).toBe(403)
    expect(forbidden.data).toMatchObject({ succeeded: false, data: null })

    expect(submitWorkflowAction(999, { action: 'Approve' }, HR).status).toBe(404)
  })

  describe('cancellation review', () => {
    const pendingIds = (caller: MockCaller) =>
      body<AssignedApprovalListDto[]>(getPendingPage(FIRST_PAGE, caller)).data.map((r) => r.id)
    const assignedIds = (caller: MockCaller) =>
      body<AssignedApprovalListDto[]>(getAssignedPage(FIRST_PAGE, caller)).data.map((r) => r.id)
    const myRow = (id: number) =>
      body<MyRequestListDto[]>(getMyRequestsPage(FIRST_PAGE, REQUESTER)).data.find(
        (r) => r.id === id,
      )!

    it('seeds a request awaiting the mock requester, with a complete DTO', () => {
      const dto = details(109, REQUESTER)
      expect(dto.availableActions).toEqual(['ApproveCancellation', 'RejectCancellation'])
      expect(Object.keys(dto.cancellation!).sort()).toEqual(
        [
          'id',
          'status',
          'stageOrder',
          'stageName',
          'requestedByUserId',
          'requestedByName',
          'requestedByEmail',
          'reason',
          'requestedAt',
          'reviewerUserId',
          'reviewerName',
          'reviewerEmail',
          'reviewComment',
          'reviewedAt',
        ].sort(),
      )
      expect(dto.cancellation).toMatchObject({
        status: 'Pending',
        reviewerUserId: mockRequester.userId,
        reviewComment: null,
        reviewedAt: null,
      })
    })

    it('reports null for a request never cancelled', () => {
      expect(details(101, REQUESTER).cancellation).toBeNull()
    })

    it('leaves the pending queue, stays assigned and waits on the creator', () => {
      submitWorkflowAction(102, { action: 'Cancel', message: 'Stop' }, HR)
      expect(pendingIds(HR)).not.toContain(102)
      expect(assignedIds(HR)).toContain(102)
      expect(myRow(102)).toMatchObject({
        currentApproverName: mockRequester.name,
        currentApproverEmail: mockRequester.email,
      })
    })

    it('reports the creator ahead of a concern recipient', () => {
      submitWorkflowAction(104, { action: 'Cancel', message: 'Stop' }, PRESIDENT)
      expect(pendingIds(PRESIDENT)).not.toContain(104)
      expect(myRow(104).currentApproverName).toBe(mockRequester.name)
    })

    it('returns to the approver after a rejection', () => {
      submitWorkflowAction(102, { action: 'Cancel', message: 'Stop' }, HR)
      submitWorkflowAction(102, { action: 'RejectCancellation', message: 'No' }, REQUESTER)
      expect(pendingIds(HR)).toContain(102)
      expect(details(102, HR)).toMatchObject({
        availableActions: ['Approve', 'Cancel', 'RaiseConcern'],
        cancellation: { status: 'Rejected', reviewComment: 'No' },
      })
      expect(myRow(102).currentApproverName).toBe('HR Manager')
    })

    it('concludes the request after an approval', () => {
      submitWorkflowAction(102, { action: 'Cancel', message: 'Stop' }, HR)
      submitWorkflowAction(102, { action: 'ApproveCancellation', message: 'Yes' }, REQUESTER)
      expect(details(102, HR)).toMatchObject({
        status: 'Cancelled',
        availableActions: [],
        cancellation: { status: 'Approved' },
      })
      expect(pendingIds(HR)).not.toContain(102)
      expect(myRow(102).currentApproverName).toBeNull()
    })

    it('clears the cancellation on update and keeps its history entry', () => {
      const result = updateRequest(
        109,
        {
          title: 'Edited',
          description: '<p>Body</p>',
          requestTypeId: 2,
          stages: [{ stageOrder: 1, stageName: 'Committee President', approverUserId: 12 }],
        },
        REQUESTER,
      )
      const after = body<ApprovalRequestDetailsDto>(result).data
      expect(after.cancellation).toBeNull()
      expect(after.history.map((h) => h.action)).toContain('CancellationRequested')
      expect(details(109, PRESIDENT).availableActions).toContain('Approve')
    })

    it('reads session data saved before cancellations existed', () => {
      const old = initialRequests.filter((r) => r.id !== 109)
      expect(old.every((r) => !('cancellation' in r))).toBe(true)
      window.sessionStorage.setItem('shraddha_mock_approval_requests', JSON.stringify(old))
      expect(details(102, HR)).toMatchObject({ cancellation: null })
      expect(submitWorkflowAction(102, { action: 'Cancel', message: 'Stop' }, HR).status).toBe(200)
      expect(details(102, REQUESTER).cancellation?.status).toBe('Pending')
    })
  })

  it('serves the default flow and eligible approvers', () => {
    const flow = body<{ president: { userId: number } }>(getDefaultFlow()).data
    expect(flow.president.userId).toBe(mockApproverUsers[0]!.userId)

    const search = (q?: string) =>
      body<{ email: string }[]>(searchEligibleApprovers(q)).data.map((u) => u.email)
    expect(search()).toHaveLength(mockApproverUsers.length)
    expect(search('hr@')).toEqual(['hr@shraddha.org'])
    expect(search('finance')).toEqual(['finance@shraddha.org'])
    expect(search('nobody')).toEqual([])
  })

  describe('createRequest', () => {
    const valid = {
      title: 'New request',
      description: '<p>Body</p>',
      requestTypeId: 2,
      stages: [
        { stageOrder: 1, stageName: 'Committee President', approverUserId: 12 },
        { stageOrder: 2, stageName: 'Finance', approverUserId: 15 },
      ],
    }

    it('creates a Pending request at Stage 1 with HTTP 201', () => {
      const result = createRequest(valid, REQUESTER)
      expect(result.status).toBe(201)
      const { id, status } = (result.data as { data: { id: number; status: string } }).data
      expect(status).toBe('Pending')
      const dto = details(id, REQUESTER)
      expect(dto.currentStageOrder).toBe(1)
      expect(dto.stages[0]).toMatchObject({ isCurrent: true, approverName: 'Committee President' })
      expect(dto.stages[1]).toMatchObject({ isCurrent: false, status: 'Pending' })
      expect(dto.history[0]?.action).toBe('Submitted')
    })

    it('rejects invalid payloads with the contract status codes', () => {
      const stage2 = valid.stages[1]!
      expect(createRequest({ ...valid, title: ' ' }, REQUESTER).status).toBe(400)
      expect(createRequest({ ...valid, description: '<p></p>' }, REQUESTER).status).toBe(400)
      expect(createRequest({ ...valid, stages: [stage2] }, REQUESTER).status).toBe(422)
      expect(
        createRequest(
          { ...valid, stages: [valid.stages[0]!, { ...stage2, approverUserId: 12 }] },
          REQUESTER,
        ).status,
      ).toBe(400)
      expect(
        createRequest(
          { ...valid, stages: [valid.stages[0]!, { ...stage2, approverUserId: 999 }] },
          REQUESTER,
        ).status,
      ).toBe(400)
    })
  })

  describe('createRequest request type and logistics', () => {
    const logistics = {
      venue: ' Main Hall ',
      startDate: '2026-12-05',
      endDate: '2026-12-05',
      startTime: '09:30:00',
      endTime: '17:00:00',
    }
    const general = {
      title: 'New request',
      description: '<p>Body</p>',
      requestTypeId: 2,
      stages: [{ stageOrder: 1, stageName: 'Committee President', approverUserId: 12 }],
    }
    const event = { ...general, requestTypeId: 1, ...logistics }
    const stored = (): Record<string, unknown>[] =>
      JSON.parse(sessionStorage.getItem('shraddha_mock_approval_requests') ?? '[]')

    it('creates an event request with HTTP 201 and stores trimmed logistics', () => {
      const result = createRequest(event, REQUESTER)
      expect(result.status).toBe(201)
      expect(result.data).toMatchObject({ succeeded: true, data: { status: 'Pending' } })
      expect(stored()[0]).toMatchObject({ ...logistics, venue: 'Main Hall', requestTypeId: 1 })
    })

    it('returns the logistics in the request details', () => {
      const { id } = (createRequest(event, REQUESTER).data as { data: { id: number } }).data
      expect(details(id, REQUESTER)).toMatchObject({ ...logistics, venue: 'Main Hall' })
    })

    it('stores no logistics for a type that does not require them', () => {
      expect(createRequest({ ...general, ...logistics }, REQUESTER).status).toBe(201)
      for (const key of Object.keys(logistics)) expect(stored()[0]).not.toHaveProperty(key)
    })

    it('accepts a later end date with an earlier clock time', () => {
      const overnight = { ...event, endDate: '2026-12-06', endTime: '08:00:00' }
      expect(createRequest(overnight, REQUESTER).status).toBe(201)
    })

    it.each([
      ['a missing request type', { requestTypeId: undefined }],
      ['an unknown request type', { requestTypeId: 999 }],
      ['no venue', { venue: undefined }],
      ['a blank venue', { venue: '   ' }],
      ['a venue over 250 characters', { venue: 'v'.repeat(251) }],
      ['no start date', { startDate: undefined }],
      ['no end date', { endDate: undefined }],
      ['no start time', { startTime: undefined }],
      ['no end time', { endTime: '' }],
      ['an end date before the start date', { endDate: '2026-12-04' }],
      ['an equal end time on the same day', { endTime: '09:30:00' }],
      ['an earlier end time on the same day', { endTime: '08:00:00' }],
    ])('rejects %s with HTTP 400 and creates nothing', (_name, change) => {
      const before = getMyRequestsPage(
        { pagination: { pageNumber: 1, pageSize: 100 }, filterMap: {} },
        REQUESTER,
      )
      const result = createRequest({ ...event, ...change } as typeof event, REQUESTER)
      expect(result.status).toBe(400)
      expect(result.data).toMatchObject({ succeeded: false, message: expect.any(String) })
      expect(
        getMyRequestsPage(
          { pagination: { pageNumber: 1, pageSize: 100 }, filterMap: {} },
          REQUESTER,
        ),
      ).toEqual(before)
    })
  })

  describe('simulated caller', () => {
    it('defaults to the President and remembers the switcher selection', () => {
      expect(getSimulatedApprover().userId).toBe(12)
      setSimulatedCaller(mockApproverUsers[1]!)
      expect(getSimulatedApprover()).toMatchObject({ userId: 13, hasApproveReject: true })
    })

    it('acts as the requester on Request screens, and the approver elsewhere', () => {
      setSimulatedCaller(mockApproverUsers[1]!)
      window.history.pushState({}, '', '/approvals/102')
      expect(resolveMockCaller().userId).toBe(13)
      window.history.pushState({}, '', '/requests/102')
      expect(resolveMockCaller().userId).toBe(mockRequester.userId)
      window.history.pushState({}, '', '/')
    })
  })

  describe('creator update and delete', () => {
    const event = {
      title: 'Edited',
      description: '<p>New body</p>',
      requestTypeId: 1,
      venue: ' Hall ',
      startDate: '2026-12-05',
      endDate: '2026-12-05',
      startTime: '09:30:00',
      endTime: '10:30:00',
      stages: [
        { stageOrder: 1, stageName: 'Committee President', approverUserId: 12 },
        { stageOrder: 2, stageName: 'HR Review', approverUserId: 13 },
      ],
    }
    const general = {
      title: 'Edited',
      description: '<p>New body</p>',
      requestTypeId: 2,
      stages: [event.stages[0]!],
    }

    it('gives every seeded request a known request type', () => {
      expect(initialRequests.every((r) => findRequestType(r.requestTypeId))).toBe(true)
    })

    it('allows only the creator to edit and delete', () => {
      expect(details(101, REQUESTER)).toMatchObject({ canEdit: true, canDelete: true })
      expect(details(101, PRESIDENT)).toMatchObject({ canEdit: false, canDelete: false })
    })

    it.each([
      [101, 'Pending'],
      [104, 'ConcernRaised'],
      [105, 'Approved'],
      [106, 'Cancelled'],
    ])('restarts approval when request %i (%s) is updated', (id) => {
      const before = details(id, REQUESTER)
      const result = updateRequest(id, event, REQUESTER)

      expect(result.status).toBe(200)
      const after = body<ApprovalRequestDetailsDto>(result).data
      expect(after).toMatchObject({
        id,
        status: 'Pending',
        currentStageOrder: 1,
        completedAt: null,
        concernRecipient: null,
        createdAt: before.createdAt,
        createdByUserId: before.createdByUserId,
        venue: 'Hall',
        requestTypeId: 1,
      })
      expect(after.stages.map((s) => [s.status, s.actionDate, s.actionMessage])).toEqual([
        ['Pending', null, null],
        ['Pending', null, null],
      ])
      expect(after.history.slice(0, -1)).toEqual(before.history)
      expect(after.history.at(-1)).toMatchObject({
        action: 'Updated',
        stageOrder: 1,
        stageName: 'Update',
        performedByUserId: mockRequester.userId,
        message: null,
      })
      expect(details(id, PRESIDENT).availableActions).toContain('Approve')
      expect(details(id, PRESIDENT).availableActions).not.toContain('ResolveConcern')
    })

    it('moves an updated request to the Stage 1 pending queue only', () => {
      updateRequest(105, event, REQUESTER)
      const ids = (caller: MockCaller) =>
        body<AssignedApprovalListDto[]>(getPendingPage(FIRST_PAGE, caller)).data.map((r) => r.id)
      expect(ids(PRESIDENT)).toContain(105)
      expect(ids(HR)).not.toContain(105)
    })

    it('clears the logistics for a type without them', () => {
      updateRequest(101, event, REQUESTER)
      updateRequest(101, general, REQUESTER)
      const dto = details(101, REQUESTER)
      for (const field of ['venue', 'startDate', 'endDate', 'startTime', 'endTime']) {
        expect(dto).not.toHaveProperty(field)
      }
    })

    it.each([
      [{ title: ' ' }, 400],
      [{ requestTypeId: 999 }, 400],
      [{ venue: '' }, 400],
      [{ stages: [{ stageOrder: 1, stageName: 'HR', approverUserId: 13 }] }, 422],
    ])('rejects %o with %i and leaves the request unchanged', (change, status) => {
      const before = details(101, REQUESTER)
      const result = updateRequest(101, { ...event, ...change }, REQUESTER)
      expect(result.status).toBe(status)
      expect(result.data).toMatchObject({ succeeded: false, message: expect.any(String) })
      expect(details(101, REQUESTER)).toEqual(before)
    })

    it('answers 403 to a non-creator and 404 for an unknown request', () => {
      expect(updateRequest(101, event, PRESIDENT).status).toBe(403)
      expect(deleteRequest(101, PRESIDENT).status).toBe(403)
      expect(updateRequest(999, event, REQUESTER).status).toBe(404)
      expect(deleteRequest(999, REQUESTER).status).toBe(404)
      expect(details(101, REQUESTER).title).not.toBe('Edited')
    })

    it.each([101, 104, 105, 106])('deletes request %i for its creator', (id) => {
      const result = deleteRequest(id, REQUESTER)
      expect(result.status).toBe(200)
      expect(result.data).toMatchObject({ succeeded: true, data: { id } })
      expect(getRequestDetails(id, REQUESTER).status).toBe(404)
      expect(updateRequest(id, event, REQUESTER).status).toBe(404)
      expect(deleteRequest(id, REQUESTER).status).toBe(404)
      expect(submitWorkflowAction(id, { action: 'Approve' }, PRESIDENT).status).toBe(404)
    })

    it('does not reissue the id of a deleted request', () => {
      const first = body<{ id: number }>(createRequest(general, REQUESTER)).data.id
      deleteRequest(first, REQUESTER)
      expect(body<{ id: number }>(createRequest(general, REQUESTER)).data.id).toBe(first + 1)
    })

    it('keeps updates and deletes in session storage', () => {
      updateRequest(101, general, REQUESTER)
      deleteRequest(102, REQUESTER)
      const stored = JSON.parse(
        window.sessionStorage.getItem('shraddha_mock_approval_requests')!,
      ) as { id: number; title: string }[]
      expect(stored.find((r) => r.id === 101)?.title).toBe('Edited')
      expect(stored.some((r) => r.id === 102)).toBe(false)
    })
  })
})
