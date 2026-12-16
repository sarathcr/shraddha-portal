import { describe, expect, it } from 'vitest'
import type { ApprovalRequestDetailsDto, ApprovalStageApiDto } from '../types/request.api.types'
import type { ApprovalHistoryDto } from '../types/request.types'
import {
  toAssignedRow,
  toCreatePayload,
  toHistoryEntries,
  toHistoryView,
  toMyRequestRow,
  toRequestView,
  toStageStatus,
  toStageView,
} from './requestMapper'

const stage = (overrides: Partial<ApprovalStageApiDto> = {}): ApprovalStageApiDto => ({
  stageOrder: 1,
  stageName: 'Committee President',
  approverUserId: 12,
  approverName: 'Anita Rao',
  approverEmail: 'president@example.com',
  status: 'Pending',
  isCurrent: false,
  actionDate: null,
  actionMessage: null,
  ...overrides,
})

const details = (
  overrides: Partial<ApprovalRequestDetailsDto> = {},
): ApprovalRequestDetailsDto => ({
  id: 7,
  title: 'Budget',
  description: '<p>Body</p>',
  status: 'Pending',
  currentStageOrder: 1,
  createdByUserId: 3,
  createdByName: 'Alex',
  createdByEmail: 'alex@example.com',
  createdAt: '2026-11-01T00:00:00Z',
  completedAt: null,
  concernRecipient: null,
  availableActions: ['Approve'],
  stages: [stage({ isCurrent: true })],
  history: [],
  ...overrides,
})

describe('requestMapper', () => {
  describe('stage status', () => {
    it.each([
      [{ status: 'Approved', isCurrent: false }, 'Completed'],
      [{ status: 'Pending', isCurrent: true }, 'Active'],
      [{ status: 'Pending', isCurrent: false }, 'Upcoming'],
      [{ status: 'ConcernRaised', isCurrent: false }, 'ConcernRaised'],
      [{ status: 'Cancelled', isCurrent: false }, 'Cancelled'],
    ] as const)('maps %j to %s', (input, expected) => {
      expect(toStageStatus(input)).toBe(expected)
    })

    it('checks isCurrent before Approved', () => {
      expect(toStageStatus({ status: 'Approved', isCurrent: true })).toBe('Active')
    })

    it('keeps a cancelled stage cancelled even if the API still marks it current', () => {
      expect(toStageStatus({ status: 'Cancelled', isCurrent: true })).toBe('Cancelled')
    })
  })

  it('maps every stage field and preserves null dates and messages', () => {
    expect(toStageView(stage({ isCurrent: true }), 7)).toEqual({
      id: 'stage-7-1',
      sequence: 1,
      title: 'Committee President',
      approverUserId: 12,
      approverName: 'Anita Rao',
      approverEmail: 'president@example.com',
      status: 'Active',
      actionDate: null,
      comment: null,
    })
    expect(
      toStageView(stage({ actionDate: 'd', actionMessage: '<p>m</p>', status: 'Approved' }), 7),
    ).toMatchObject({ actionDate: 'd', comment: '<p>m</p>', status: 'Completed' })
  })

  it('maps every history field', () => {
    expect(
      toHistoryView({
        id: 5,
        stageOrder: 2,
        stageName: 'HR',
        performedByUserId: 4,
        performedByName: 'Hari',
        performedByEmail: 'hr@example.com',
        action: 'ConcernRaised',
        message: null,
        actionDate: '2026-11-02T00:00:00Z',
        performedByRoles: [{ id: 2, roleName: 'HR' }],
      }),
    ).toEqual({
      id: '5',
      stageSequence: 2,
      stageTitle: 'HR',
      actorName: 'Hari',
      actorEmail: 'hr@example.com',
      action: 'ConcernRaised',
      comment: null,
      timestamp: '2026-11-02T00:00:00Z',
      roles: [{ id: 2, roleName: 'HR' }],
    })
  })

  it('treats missing or null performedByRoles as empty', () => {
    const base = {
      id: 5,
      stageOrder: 2,
      stageName: 'HR',
      performedByUserId: 4,
      performedByName: 'Hari',
      performedByEmail: 'hr@example.com',
      action: 'Approved' as const,
      message: null,
      actionDate: '2026-11-02T00:00:00Z',
    }
    expect(toHistoryView(base).roles).toEqual([])
    expect(toHistoryView({ ...base, performedByRoles: null }).roles).toEqual([])
  })

  it('maps request details', () => {
    expect(toRequestView(details())).toMatchObject({
      id: '7',
      title: 'Budget',
      descriptionHtml: '<p>Body</p>',
      createdBy: 'Alex',
      creatorEmail: 'alex@example.com',
      createdAt: '2026-11-01T00:00:00Z',
      status: 'Pending',
      currentStageSequence: 1,
      currentApproverName: 'Anita Rao',
      currentApproverEmail: 'president@example.com',
      concernRecipient: null,
      availableActions: ['Approve'],
    })
  })

  it('uses the concern recipient as the current assignee', () => {
    const recipient = { userId: 3, name: 'Alex', email: 'alex@example.com', isRequester: true }
    const view = toRequestView(
      details({ status: 'ConcernRaised', concernRecipient: recipient, stages: [stage()] }),
    )
    expect(view.currentApproverName).toBe('Alex')
    expect(view.concernRecipient).toEqual(recipient)
  })

  it.each(['Approved', 'Cancelled'] as const)(
    'gives a %s request no assignee, whatever else it reports',
    (status) => {
      const recipient = { userId: 3, name: 'Alex', email: 'a@e', isRequester: true }
      const view = toRequestView(details({ status, concernRecipient: recipient }))
      expect(view).toMatchObject({ currentApproverName: '', currentApproverEmail: '' })
    },
  )

  it('gives an open request with no one to act no assignee', () => {
    const view = toRequestView(details({ stages: [stage()] }))
    expect(view).toMatchObject({ currentApproverName: '', currentApproverEmail: '' })
  })

  const cancellation = {
    id: 1,
    status: 'Pending' as const,
    stageOrder: 1,
    stageName: 'Committee President',
    requestedByUserId: 12,
    requestedByName: 'Anita Rao',
    requestedByEmail: 'president@example.com',
    reason: '<p>Sponsor withdrew</p>',
    requestedAt: '2026-11-26T09:30:00Z',
    reviewerUserId: 3,
    reviewerName: 'Nisha Rao',
    reviewerEmail: 'nisha@example.com',
    reviewComment: null,
    reviewedAt: null,
  }

  it('assigns a pending cancellation to its reviewer, ahead of a concern recipient', () => {
    const recipient = { userId: 12, name: 'Anita Rao', email: 'a@e', isRequester: false }
    const view = toRequestView(
      details({ status: 'ConcernRaised', concernRecipient: recipient, cancellation }),
    )
    expect(view.cancellation).toEqual(cancellation)
    expect(view).toMatchObject({
      currentApproverName: 'Nisha Rao',
      currentApproverEmail: 'nisha@example.com',
    })
  })

  it('returns the assignee to the current stage once a cancellation is rejected', () => {
    const rejected = { ...cancellation, status: 'Rejected' as const }
    const view = toRequestView(details({ cancellation: rejected }))
    expect(view.currentApproverName).toBe('Anita Rao')
  })

  it.each([undefined, null])('maps a %s cancellation to null', (value) => {
    expect(toRequestView(details({ cancellation: value })).cancellation).toBeNull()
  })

  it('tolerates missing availableActions and history', () => {
    const view = toRequestView({
      ...details(),
      availableActions: undefined,
      history: undefined,
    } as unknown as ApprovalRequestDetailsDto)
    expect(view.availableActions).toEqual([])
    expect(view.history).toEqual([])
  })

  it('maps a my-requests row, with concluded labels for null approvers', () => {
    const row = {
      id: 9,
      title: 'T',
      descriptionPreview: 'Preview',
      createdByName: 'Alex',
      createdByEmail: 'alex@example.com',
      createdAt: 'c',
      status: 'Approved' as const,
      currentStageOrder: 2,
      currentStageName: null,
      currentApproverName: null,
      currentApproverEmail: null,
    }
    expect(toMyRequestRow(row)).toMatchObject({
      id: '9',
      descriptionHtml: 'Preview',
      createdBy: 'Alex',
      currentStageSequence: 2,
      currentApproverName: 'Completed',
      currentApproverEmail: '',
      availableActions: [],
    })
    expect(
      toMyRequestRow({
        ...row,
        status: 'Pending',
        currentApproverName: 'Hari',
        currentApproverEmail: 'h@e',
      }),
    ).toMatchObject({ currentApproverName: 'Hari', currentApproverEmail: 'h@e' })
  })

  it('exposes the stage of an open assigned row as active, and none once concluded', () => {
    const row = {
      id: 9,
      title: 'T',
      descriptionPreview: 'Preview',
      requestByName: 'Alex',
      requestByEmail: 'alex@example.com',
      submittedDate: 's',
      status: 'Pending' as const,
      stageOrder: 2,
      stageName: 'HR',
    }
    const open = toAssignedRow(row)
    expect(open).toMatchObject({ id: '9', createdBy: 'Alex', createdAt: 's' })
    expect(open.stages[0]).toMatchObject({ sequence: 2, title: 'HR', status: 'Active' })
    expect(toAssignedRow({ ...row, status: 'ConcernRaised' }).stages).toHaveLength(1)
    expect(toAssignedRow({ ...row, status: 'Approved' }).stages).toEqual([])
  })

  it('carries the Fund Transfer kind on rows and the transfer block on details', () => {
    const row = {
      id: 9,
      title: 'Fund Transfer – Alpha – November 2026',
      descriptionPreview: '',
      requestByName: 'Arun',
      requestByEmail: 'arun@example.com',
      submittedDate: 's',
      status: 'Pending' as const,
      stageOrder: 1,
      stageName: 'Treasurer',
    }
    expect(toAssignedRow({ ...row, requestKind: 'FundTransfer' }).requestKind).toBe('FundTransfer')
    expect(toAssignedRow(row)).not.toHaveProperty('requestKind')

    const fundTransfer = {
      fundGroupName: 'Alpha',
      coordinatorName: 'Asha',
      collectionKind: 'monthly' as const,
      collectionLabel: 'November 2026',
      committeeYear: '2026-2027',
      amount: 3000,
      paidCount: 3,
      memberCount: 3,
      transferredByName: 'Arun',
      transferredOn: '2026-11-02T10:00:00Z',
      screenshotName: 'r.png',
      screenshotUrl: 'https://example.org/r.png',
      transferStatus: 'awaiting-approval' as const,
    }
    const view = toRequestView(details({ fundTransfer }))
    expect(view).toMatchObject({ requestKind: 'FundTransfer', fundTransfer })
    expect(view.fundTransfer).not.toBe(fundTransfer)
    const plain = toRequestView(details({ fundTransfer: null }))
    expect(plain).not.toHaveProperty('fundTransfer')
    expect(plain).not.toHaveProperty('requestKind')
  })

  it('maps event logistics from the details, and omits them when the API sends none', () => {
    const base = {
      id: 1,
      title: 'T',
      description: 'D',
      status: 'Pending' as const,
      currentStageOrder: 1,
      createdByUserId: 1,
      createdByName: 'A',
      createdByEmail: 'a@e',
      createdAt: 's',
      completedAt: null,
      concernRecipient: null,
      availableActions: [],
      stages: [],
      history: [],
    }
    const logistics = {
      venue: 'Hall',
      startDate: '2026-12-05',
      startTime: '09:30:00',
      endDate: '2026-12-05',
      endTime: '17:00:00',
    }
    expect(toRequestView({ ...base, ...logistics }).logistics).toEqual(logistics)
    expect(toRequestView({ ...base, venue: 'Hall' }).logistics).toMatchObject({ startDate: '' })
    expect(toRequestView({ ...base, venue: null, startDate: null })).not.toHaveProperty('logistics')
  })

  it('builds the create payload with only contract fields', () => {
    expect(
      toCreatePayload({
        title: 'T',
        descriptionHtml: '<p>D</p>',
        requestTypeId: 2,
        stages: [
          {
            sequence: 1,
            title: 'Committee President',
            approverUserId: 12,
            approverName: 'Anita',
            approverEmail: 'a@e',
          },
        ],
      }),
    ).toEqual({
      title: 'T',
      description: '<p>D</p>',
      requestTypeId: 2,
      stages: [{ stageOrder: 1, stageName: 'Committee President', approverUserId: 12 }],
    })
  })

  it('adds trimmed venue and local dates and times for event logistics', () => {
    const payload = toCreatePayload({
      title: 'T',
      descriptionHtml: 'D',
      requestTypeId: 1,
      logistics: {
        venue: '  Main Hall ',
        startAt: new Date(2026, 11, 5, 9, 30, 15),
        endAt: new Date(2026, 11, 5, 17, 0),
      },
      stages: [],
    })
    expect(payload).toEqual({
      title: 'T',
      description: 'D',
      requestTypeId: 1,
      venue: 'Main Hall',
      startDate: '2026-12-05',
      endDate: '2026-12-05',
      startTime: '09:30:00',
      endTime: '17:00:00',
      stages: [],
    })
  })

  it('omits every logistics key when there are no logistics', () => {
    const payload = toCreatePayload({
      title: 'T',
      descriptionHtml: 'D',
      requestTypeId: 2,
      stages: [],
    })
    expect(Object.keys(payload).sort()).toEqual(['description', 'requestTypeId', 'stages', 'title'])
  })

  describe('toHistoryEntries', () => {
    const item = (id: string, timestamp: string, extra = {}) => ({
      id,
      stageSequence: 2,
      stageTitle: 'HR Review',
      actorName: 'HR Manager',
      actorEmail: 'hr@shraddha.org',
      action: 'Approved' as const,
      comment: '<p>Looks <strong>good</strong></p>',
      timestamp,
      ...extra,
    })

    const entriesFor = (history: ApprovalHistoryDto[]) => toHistoryEntries({ history })
    const roles = (...names: string[]) => names.map((roleName, i) => ({ id: 100 + i, roleName }))

    it('maps actor, timestamp, comment, and roles onto the shared history entry', () => {
      expect(
        entriesFor([item('h1', '2026-10-16T10:00:00Z', { roles: roles('President') })]),
      ).toEqual([
        {
          id: 'h1',
          action: 'Approved',
          title: 'Approved at Stage 2 · HR Review',
          user: 'HR Manager',
          date: '2026-10-16T10:00:00Z',
          meta: 'President',
          description: '<p>Looks <strong>good</strong></p>',
        },
      ])
    })

    it('labels the creator by their roles, not a hardcoded Requester', () => {
      const [entry] = entriesFor([
        item('h1', '2026-10-16T10:00:00Z', {
          actorEmail: 'requester@shraddha.org',
          roles: roles('Super Admin'),
        }),
      ])
      expect(entry!.meta).toBe('Super Admin')
    })

    it('orders entries newest first', () => {
      const entries = entriesFor([
        item('old', '2026-10-15T09:00:00Z'),
        item('new', '2026-10-17T09:00:00Z'),
        item('mid', '2026-10-16T09:00:00Z'),
      ])
      expect(entries.map((e) => e.id)).toEqual(['new', 'mid', 'old'])
    })

    // Shaped like a real API response: one submission, then seven saves in a row
    const superAdmin = roles('Normal User', 'Super Admin')
    const realHistory = (): ApprovalHistoryDto[] => [
      item('208', '2026-12-14T11:55:09.76643', {
        stageSequence: 1,
        stageTitle: 'Submission',
        actorName: 'Super Admin',
        actorEmail: 'superadmin@shraddha.com',
        action: 'Submitted',
        comment: 'Request created and submitted for review',
        roles: superAdmin,
      }),
      ...[
        '2026-12-14T11:56:03',
        '2026-12-14T11:56:43',
        '2026-12-14T11:56:59',
        '2026-12-14T11:57:29',
        '2026-12-14T11:57:41',
        '2026-12-14T11:59:21',
        '2026-12-14T12:01:19',
      ].map((timestamp, i) =>
        item(String(209 + i), timestamp, {
          stageSequence: 1,
          stageTitle: 'Update',
          actorName: 'Super Admin',
          actorEmail: 'superadmin@shraddha.com',
          action: 'Updated',
          comment: null,
          roles: superAdmin,
        }),
      ),
    ]

    it('lists every edit as its own entry, newest first', () => {
      const entries = entriesFor(realHistory())
      expect(entries).toHaveLength(8)
      expect(entries.slice(0, 7).every((e) => e.title === 'Edited the request')).toBe(true)
      expect(entries.map((e) => e.id).slice(0, 2)).toEqual(['215', '214'])
      expect(entries.at(-1)!.title).toBe('Submitted the request for approval')
      expect(entries[0]).not.toHaveProperty('description')
    })

    it('drops the automatic submission message and a role that only repeats the name', () => {
      const submitted = entriesFor(realHistory()).at(-1)!
      expect(submitted).not.toHaveProperty('description')
      expect(submitted).not.toHaveProperty('meta')
    })

    it('describes each workflow action as a sentence', () => {
      const titles = (
        [
          'ConcernRaised',
          'ConcernResolved',
          'Cancelled',
          'ApprovalRevoked',
          'CancellationRequested',
          'CancellationApproved',
          'CancellationRejected',
        ] as const
      ).map(
        (action, i) => entriesFor([item(`x${i}`, '2026-10-16T10:00:00Z', { action })])[0]!.title,
      )
      expect(titles).toEqual([
        'Raised a concern at Stage 2 · HR Review',
        'Responded to the concern and continued the flow',
        'Cancelled the request',
        'Revoked the approval at Stage 2 · HR Review',
        'Requested to cancel the request',
        'Approved the cancellation',
        'Rejected the cancellation; the flow continues',
      ])
    })

    it('omits an empty comment and a missing role label', () => {
      const [entry] = entriesFor([item('h1', '2026-10-16T10:00:00Z', { comment: null, roles: [] })])
      expect(entry).not.toHaveProperty('description')
      expect(entry).not.toHaveProperty('meta')
    })
  })

  describe('edit and delete fields', () => {
    const row = {
      id: 1,
      title: 'T',
      descriptionPreview: 'P',
      createdByName: 'A',
      createdByEmail: 'a@e',
      createdAt: 'c',
      status: 'Pending' as const,
      currentStageOrder: 1,
      currentStageName: null,
      currentApproverName: null,
      currentApproverEmail: null,
    }

    it.each([true, false])('passes canEdit and canDelete %s through', (flag) => {
      const flags = { canEdit: flag, canDelete: flag }
      expect(toRequestView(details(flags))).toMatchObject(flags)
      expect(toMyRequestRow({ ...row, ...flags })).toMatchObject(flags)
    })

    it('leaves absent flags and request type absent', () => {
      for (const view of [toRequestView(details()), toMyRequestRow(row)]) {
        expect(view).not.toHaveProperty('canEdit')
        expect(view).not.toHaveProperty('canDelete')
        expect(view).not.toHaveProperty('requestTypeId')
      }
    })

    it('passes the request type id through', () => {
      expect(toRequestView(details({ requestTypeId: 4 })).requestTypeId).toBe(4)
    })

    it('labels an Updated history entry with the performer role', () => {
      const entry = toHistoryView({
        id: 9,
        stageOrder: 1,
        stageName: 'Update',
        performedByUserId: 3,
        performedByName: 'Alex',
        performedByEmail: 'alex@example.com',
        action: 'Updated',
        message: null,
        actionDate: '2026-11-02T00:00:00Z',
        performedByRoles: [{ id: 3, roleName: 'Treasurer' }],
      })
      expect(toHistoryEntries({ history: [entry] })).toEqual([
        {
          id: '9',
          action: 'Updated',
          title: 'Edited the request',
          user: 'Alex',
          date: '2026-11-02T00:00:00Z',
          meta: 'Treasurer',
        },
      ])
    })
  })
})
