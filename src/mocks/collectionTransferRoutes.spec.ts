import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { matchMockRoute } from './mockRegistry'
import { resetMockFundGroups } from './fixtures/fundGroup.fixture'
import {
  MOCK_ACTIVE_COMMITTEE_ID as ACTIVE,
  MOCK_INACTIVE_COMMITTEE_ID as INACTIVE,
  TRANSFERRED_MESSAGE,
  findMonthRecord,
  mockMonthlyCollections,
} from './fixtures/fundCollection.fixture'
import {
  findVoluntaryRecord,
  mockVoluntaryHistory,
  resetMockFundCollections,
} from './fixtures/voluntaryContribution.fixture'
import { mockCollectionSettings } from './fixtures/collectionSettings.fixture'
import {
  getAssignedPage,
  getMyRequestsPage,
  getRequestDetails,
  mockApproverUsers,
  resetMockRequests,
  setSimulatedCaller,
  submitWorkflowAction,
} from './fixtures/request.fixture'
import { loadRecords, resetStoredRequests } from './fixtures/requestMockStore'
import { getAvailableActions } from './fixtures/requestRules'
import { mockTransferRequester, mockTreasurer } from './fundTransferApprovals'
import {
  AMOUNT_MISMATCH_MESSAGE,
  NOT_FULLY_PAID_MESSAGE,
  readTransferForm,
} from './treasurerTransfers'

type Res = { status: number; data: any } // eslint-disable-line @typescript-eslint/no-explicit-any
const call = (url: string, method = 'GET', body?: unknown) =>
  matchMockRoute(url, method, body) as Res

const UPCOMING = 'committee-2027'
const file = (name = 'upi-receipt.png', type = 'image/png', size = 1024) =>
  new File([new Uint8Array(size)], name, { type })
const form = (fields: Record<string, string | File>) => {
  const data = new FormData()
  Object.entries(fields).forEach(([key, value]) => data.append(key, value))
  return data
}
const group = (month: string, id: string) =>
  findMonthRecord(ACTIVE, month)!.fundGroups.find((g) => g.fundGroupId === id)!
const transfersUrl = (month: string, id: string) => `/monthly/${month}/fund-groups/${id}/transfers`
const memberUrl = (month: string, id: string, member: string) =>
  `/monthly/${month}/fund-groups/${id}/members/${member}`

beforeEach(() => {
  resetMockFundGroups()
  resetMockFundCollections(new Date(2026, 10, 25))
})
afterAll(() => resetMockFundCollections())

describe('treasurer transfer mock routes', () => {
  it('seeds not fully paid, ready to transfer (with a mark) and transferred groups', () => {
    expect(group('2026-09', 'fg-1')).toMatchObject({
      canTransfer: false,
      transferStatus: 'not-transferred',
    })
    expect(group('2026-08', 'fg-1')).toMatchObject({
      transferStatus: 'transferred',
      canTransfer: false,
      transfer: { amount: 1500, screenshotName: 'upi-receipt.png' },
    })
    const youth = group('2026-08', 'fg-3')
    expect(youth).toMatchObject({
      collectedAmount: 500,
      paidCount: 2,
      canTransfer: true,
      status: 'completed',
    })
    expect(youth.members[1]).toMatchObject({
      status: 'marked-paid',
      paidAmount: null,
      markedPaidComment: 'Member on long-term medical leave; waived by committee.',
      markedPaidBy: 'Arun Kumar',
    })
    const temple = findVoluntaryRecord('vc-1')!.fundGroups[0]!
    expect(temple.transfer!.screenshotUrl).toMatch(/^data:application\/pdf;base64,/)
  })

  it('records the transfer awaiting approval, with a Fund Transfer request for the Treasurer', () => {
    const res = call(
      transfersUrl('2026-08', 'fg-3'),
      'POST',
      form({ committeeId: ACTIVE, amount: '500', screenshot: file() }),
    )
    expect(res).toMatchObject({
      status: 201,
      data: {
        amount: 500,
        screenshotName: 'upi-receipt.png',
        transferredByName: 'Arun Kumar',
        status: 'awaiting-approval',
      },
    })
    expect(group('2026-08', 'fg-3')).toMatchObject({
      transferStatus: 'awaiting-approval',
      canTransfer: false,
    })
    const request = loadRecords().find((r) => r.id === res.data.approvalRequestId)!
    expect(request).toMatchObject({
      title: 'Fund Transfer – Youth Wing – August 2026',
      status: 'Pending',
      createdByUserId: mockTransferRequester.userId,
      fundTransfer: { transferId: res.data.id },
    })
    expect(request.stages).toHaveLength(1)
    expect(request.description).toContain('₹500.00')
    const again = form({ committeeId: ACTIVE, amount: '500', screenshot: file() })
    expect(call(transfersUrl('2026-08', 'fg-3'), 'POST', again)).toMatchObject({
      status: 409,
      data: { message: TRANSFERRED_MESSAGE },
    })
  })

  describe('the Treasurer decision', () => {
    const treasurer = { ...mockTreasurer, hasApproveReject: true }
    const submit = () =>
      call(
        transfersUrl('2026-08', 'fg-3'),
        'POST',
        form({ committeeId: ACTIVE, amount: '500', screenshot: file() }),
      ).data.approvalRequestId as number
    const summary = () => call(`/summary?committeeId=${ACTIVE}`).data

    beforeEach(() => resetStoredRequests())

    it('offers the Treasurer only Approve and Cancel, and the requester no edit or delete', () => {
      const id = submit()
      const record = loadRecords().find((r) => r.id === id)!
      expect(getAvailableActions(record, treasurer)).toEqual(['Approve', 'Cancel'])
      const concern = submitWorkflowAction(id, { action: 'RaiseConcern', message: 'x' }, treasurer)
      expect(concern.status).toBe(422)
      const requester = { ...mockTransferRequester, hasApproveReject: false }
      const details = submitWorkflowAction(id, { action: 'Approve' }, requester)
      expect(details.status).toBe(403)
    })

    it('lists the request on the Treasurer’s Approvals only', () => {
      const id = submit()
      const page = { pagination: { pageNumber: 1, pageSize: 50 }, filterMap: {} }
      const ids = (caller: typeof treasurer) =>
        (getAssignedPage(page, caller).data as { data: { id: number }[] }).data.map((r) => r.id)
      expect(ids(treasurer)).toContain(id)
      const president = { ...mockApproverUsers[0]!, hasApproveReject: true }
      expect(ids(president)).not.toContain(id)
    })

    it('is the Treasurer’s only: not in My Requests, and not found for anyone else', () => {
      const id = submit()
      const page = { pagination: { pageNumber: 1, pageSize: 50 }, filterMap: {} }
      const coordinator = { ...mockTransferRequester, hasApproveReject: false }
      const mine = getMyRequestsPage(page, coordinator).data as { data: { id: number }[] }
      expect(mine.data.map((r) => r.id)).not.toContain(id)
      expect(getRequestDetails(id, coordinator).status).toBe(404)
      const president = { ...mockApproverUsers[0]!, hasApproveReject: true }
      expect(getRequestDetails(id, president).status).toBe(404)
      expect(getRequestDetails(id, treasurer).status).toBe(200)
      // Still listed for the Treasurer once decided
      submitWorkflowAction(id, { action: 'Approve' }, treasurer)
      const approved = { ...page, filterMap: { status: 'Approved' } }
      const ids = (getAssignedPage(approved, treasurer).data as { data: { id: number }[] }).data
      expect(ids.map((r) => r.id)).toContain(id)
    })

    it('describes the transfer on the request, with its live status, for months and voluntary', () => {
      const id = submit()
      const detailsOf = (requestId: number) =>
        (getRequestDetails(requestId, treasurer).data as { data: Record<string, unknown> }).data
      expect(detailsOf(id).fundTransfer).toEqual({
        fundGroupName: 'Youth Wing',
        coordinatorName: 'Meera Iyer',
        collectionKind: 'monthly',
        collectionLabel: 'August 2026',
        committeeYear: '2026-2027',
        amount: 500,
        paidCount: 2,
        memberCount: 2,
        transferredByName: 'Arun Kumar',
        transferredOn: expect.any(String),
        screenshotName: 'upi-receipt.png',
        screenshotUrl: expect.any(String),
        transferStatus: 'awaiting-approval',
      })
      submitWorkflowAction(id, { action: 'Approve' }, treasurer)
      expect(detailsOf(id).fundTransfer).toMatchObject({ transferStatus: 'transferred' })
      const page = { pagination: { pageNumber: 1, pageSize: 50 }, filterMap: {} }
      const rows = (
        getAssignedPage(page, treasurer).data as { data: { id: number; requestKind?: string }[] }
      ).data
      expect(rows.find((r) => r.id === id)?.requestKind).toBe('FundTransfer')

      const voluntary = call(
        '/voluntary/vc-1/fund-groups/fg-3/transfers',
        'POST',
        form({
          committeeId: ACTIVE,
          amount: String(
            findVoluntaryRecord('vc-1')!.fundGroups.find((g) => g.fundGroupId === 'fg-3')!
              .collectedAmount,
          ),
          screenshot: file(),
        }),
      ).data.approvalRequestId as number
      expect(detailsOf(voluntary).fundTransfer).toMatchObject({
        collectionKind: 'voluntary',
        collectionLabel: 'Temple Renovation',
      })
    })

    it('tells the month whether the viewer can open the request', () => {
      submit()
      const transferOf = () =>
        call(`/monthly/2026-08?committeeId=${ACTIVE}`).data.fundGroups.find(
          (g: { fundGroupId: string }) => g.fundGroupId === 'fg-3',
        ).transfer
      resetMockRequests()
      expect(transferOf().canViewRequest).toBe(false)
      setSimulatedCaller(mockTreasurer)
      expect(transferOf().canViewRequest).toBe(true)
      resetMockRequests()
    })

    it('approves: the group is Transferred and counts in the summary', () => {
      const before = summary().totalTransferred
      const id = submit()
      expect(summary().totalTransferred).toBe(before)
      expect(submitWorkflowAction(id, { action: 'Approve' }, treasurer).status).toBe(200)
      expect(group('2026-08', 'fg-3')).toMatchObject({
        transferStatus: 'transferred',
        transfer: { status: 'approved', approvedByName: mockTreasurer.name },
      })
      expect(summary().totalTransferred).toBe(before + 500)
      expect(loadRecords().find((r) => r.id === id)!.status).toBe('Approved')
    })

    it('rejects at once: Not transferred with the reason, and can be submitted again', () => {
      const id = submit()
      const res = submitWorkflowAction(id, { action: 'Cancel', message: 'Wrong amount' }, treasurer)
      expect(res.status).toBe(200)
      // No cancellation for the requester to review
      const record = loadRecords().find((r) => r.id === id)!
      expect(record.status).toBe('Cancelled')
      expect(record.cancellation ?? null).toBeNull()
      expect(group('2026-08', 'fg-3')).toMatchObject({
        transferStatus: 'not-transferred',
        canTransfer: true,
        transfer: { status: 'rejected', rejectionReason: 'Wrong amount' },
      })
      expect(submit()).toBeGreaterThan(id)
      expect(group('2026-08', 'fg-3').transferStatus).toBe('awaiting-approval')
    })
  })

  it('enforces fully paid, something collected, amount = collected and the file rules', () => {
    const post = (month: string, id: string, fields: Record<string, string | File>) =>
      call(transfersUrl(month, id), 'POST', form({ committeeId: ACTIVE, ...fields }))
    expect(post('2026-09', 'fg-1', { amount: '1000', screenshot: file() }).data.message).toBe(
      NOT_FULLY_PAID_MESSAGE,
    )
    expect(post('2026-08', 'fg-3', { amount: '499', screenshot: file() }).data.message).toBe(
      AMOUNT_MISMATCH_MESSAGE,
    )
    const bad = ['Upload a PNG, JPG, WEBP or PDF up to 5 MB.']
    expect(post('2026-08', 'fg-3', { amount: '500' }).data.errors.screenshot).toEqual(bad)
    expect(
      post('2026-08', 'fg-3', { amount: '500', screenshot: file('a.gif', 'image/gif') }).data.errors
        .screenshot,
    ).toEqual(bad)
    const big = file('big.pdf', 'application/pdf', 5 * 1024 * 1024 + 1)
    expect(post('2026-08', 'fg-3', { amount: '500', screenshot: big }).status).toBe(400)
    // Every member marked as paid: nothing collected
    const youth = group('2026-08', 'fg-3')
    call(`${memberUrl('2026-08', 'fg-3', 'u6')}?committeeId=${ACTIVE}`, 'DELETE')
    call(`${memberUrl('2026-08', 'fg-3', 'u6')}/mark-paid`, 'PUT', {
      committeeId: ACTIVE,
      comment: 'Waived',
    })
    expect(youth).toMatchObject({ collectedAmount: 0, canTransfer: false, status: 'completed' })
    expect(post('2026-08', 'fg-3', { amount: '0', screenshot: file() }).data.message).toBe(
      'Nothing to transfer.',
    )
  })

  it('returns 404 for an unknown group or month, and 409 for the Inactive committee', () => {
    const fields = { amount: '10', screenshot: file() }
    expect(
      call(transfersUrl('2026-08', 'nope'), 'POST', form({ committeeId: ACTIVE, ...fields }))
        .status,
    ).toBe(404)
    expect(
      call(transfersUrl('2026-12', 'fg-1'), 'POST', form({ committeeId: ACTIVE, ...fields }))
        .status,
    ).toBe(404)
    const inactive = '/monthly/2026-03/fund-groups/fg-1/transfers'
    expect(call(inactive, 'POST', form({ committeeId: INACTIVE, ...fields }))).toMatchObject({
      status: 409,
      data: { message: 'Committee 2025-2026 is inactive. Contributions cannot be changed.' },
    })
  })

  it('records voluntary transfers with history', () => {
    const url = '/voluntary/vc-1/fund-groups/fg-3/transfers'
    const res = call(url, 'POST', { committeeId: ACTIVE, amount: '2000', screenshot: file() })
    expect(res.status).toBe(201)
    expect(mockVoluntaryHistory['vc-1']!.at(-1)!.description).toBe(
      'Transferred to the treasurer for fg-3',
    )
    const inactive = '/voluntary/vc-3/fund-groups/fg-1/transfers'
    expect(call(inactive, 'POST', { amount: '1', screenshot: file() }).status).toBe(409)
  })

  it('locks member writes once the group is transferred', () => {
    const member = memberUrl('2026-08', 'fg-1', 'u1')
    const locked = { status: 409, data: { message: TRANSFERRED_MESSAGE } }
    expect(call(`${member}?committeeId=${ACTIVE}`, 'DELETE')).toMatchObject(locked)
    expect(
      call(member, 'PUT', { committeeId: ACTIVE, amount: 100, paidOn: '2026-08-31' }),
    ).toMatchObject(locked)
    expect(call(`${member}/mark-paid`, 'PUT', { committeeId: ACTIVE, comment: 'x' })).toMatchObject(
      locked,
    )
  })

  it('reads plain object bodies and empty bodies', () => {
    expect(readTransferForm(null)).toEqual({ committeeId: null, amount: '', screenshot: null })
  })
})

describe('mark as paid mock routes', () => {
  const pending = memberUrl('2026-09', 'fg-1', 'u1')

  it('marks a Pending member with a comment; collected is unchanged and it counts as paid', () => {
    const before = group('2026-09', 'fg-1').collectedAmount
    const res = call(`${pending}/mark-paid`, 'PUT', { committeeId: ACTIVE, comment: '  Waived  ' })
    expect(res).toMatchObject({
      status: 200,
      data: { status: 'marked-paid', markedPaidComment: 'Waived', markedPaidBy: 'Arun Kumar' },
    })
    expect(group('2026-09', 'fg-1')).toMatchObject({
      collectedAmount: before,
      paidCount: 3,
      status: 'completed',
      canTransfer: true,
    })
    const month = call(`/monthly/2026-09?committeeId=${ACTIVE}`).data
    expect(month).toMatchObject({ status: 'completed', pendingGroups: [] })
    expect(
      call(`${pending}/mark-paid`, 'PUT', { committeeId: ACTIVE, comment: 'Again' }).status,
    ).toBe(409)
  })

  it('validates the comment, and removes a mark with DELETE', () => {
    const put = (comment: string) =>
      call(`${pending}/mark-paid`, 'PUT', { committeeId: ACTIVE, comment })
    expect(put(' ').data.errors).toEqual({ comment: ['Comment is required.'] })
    expect(put('x'.repeat(501)).data.errors).toEqual({
      comment: ['Comment must be 500 characters or fewer.'],
    })
    put('Waived')
    expect(call(`${pending}?committeeId=${ACTIVE}`, 'DELETE').status).toBe(204)
    expect(group('2026-09', 'fg-1').members[0]).toMatchObject({
      status: 'pending',
      markedPaidComment: null,
    })
    expect(call(`${pending}?committeeId=${ACTIVE}`, 'DELETE').status).toBe(404)
  })

  it('marks voluntary members with history, and 409 for the Inactive committee', () => {
    const url = '/voluntary/vc-2/fund-groups/fg-1/members/u1/mark-paid'
    expect(call(url, 'PUT', { comment: 'Waived' }).status).toBe(200)
    expect(mockVoluntaryHistory['vc-2']!.at(-1)!.description).toBe(
      'Marked as paid amount for member u1',
    )
    const inactive = '/voluntary/vc-4/fund-groups/fg-1/members/u1/mark-paid'
    expect(call(inactive, 'PUT', { comment: 'Waived' }).status).toBe(409)
  })
})

describe('mark as not paid mock routes', () => {
  const pending = memberUrl('2026-09', 'fg-1', 'u1')
  const put = (comment: string, url = pending) =>
    call(`${url}/mark-not-paid`, 'PUT', { committeeId: ACTIVE, comment })

  it('marks a Pending member not paid: resolved, collects nothing, group can transfer', () => {
    const before = group('2026-09', 'fg-1').collectedAmount
    expect(put('  Opted out  ')).toMatchObject({
      status: 200,
      data: {
        status: 'marked-not-paid',
        markedPaidComment: 'Opted out',
        paidAmount: null,
        dueAmount: 0,
      },
    })
    expect(group('2026-09', 'fg-1')).toMatchObject({
      collectedAmount: before,
      paidCount: 3,
      status: 'completed',
      canTransfer: true,
    })
    expect(put('Again').status).toBe(409)
  })

  it('validates the comment, and DELETE returns the member to pending', () => {
    expect(put(' ').data.errors).toEqual({ comment: ['Comment is required.'] })
    expect(put('x'.repeat(501)).status).toBe(400)
    put('Opted out')
    expect(call(`${pending}?committeeId=${ACTIVE}`, 'DELETE').status).toBe(204)
    expect(group('2026-09', 'fg-1').members[0]).toMatchObject({
      status: 'pending',
      markedPaidComment: null,
      dueAmount: 500,
    })
  })

  it('returns 404 for an unknown member, and 409 for a locked group or Inactive committee', () => {
    expect(put('x', memberUrl('2026-09', 'fg-1', 'nope')).status).toBe(404)
    expect(put('x', memberUrl('2026-08', 'fg-1', 'u1')).status).toBe(409)
    const inactive = '/monthly/2026-03/fund-groups/fg-1/members/u1/mark-not-paid'
    expect(call(inactive, 'PUT', { committeeId: INACTIVE, comment: 'x' }).status).toBe(409)
  })

  it('marks voluntary members with history', () => {
    const url = '/voluntary/vc-2/fund-groups/fg-1/members/u1/mark-not-paid'
    expect(call(url, 'PUT', { comment: 'Opted out' }).status).toBe(200)
    expect(mockVoluntaryHistory['vc-2']!.at(-1)!.description).toBe(
      'Marked as not paid amount for member u1',
    )
    const inactive = '/voluntary/vc-4/fund-groups/fg-1/members/u1/mark-not-paid'
    expect(call(inactive, 'PUT', { comment: 'x' }).status).toBe(409)
  })

  it('shows the remaining balance for a part payment, and accepts a 0 amount', () => {
    const url = memberUrl('2026-09', 'fg-1', 'u1')
    call(url, 'PUT', { committeeId: ACTIVE, amount: 300, paidOn: '2026-09-10' })
    expect(group('2026-09', 'fg-1').members[0]).toMatchObject({ paidAmount: 300, dueAmount: 200 })
    call(url, 'PUT', { committeeId: ACTIVE, amount: 0, paidOn: '2026-09-10' })
    expect(group('2026-09', 'fg-1').members[0]).toMatchObject({ status: 'paid', paidAmount: 0 })
  })
})

describe('mock fixtures for resolution cases', () => {
  it('seeds a not paid member, a part payment and a zero amount', () => {
    const months = mockMonthlyCollections.filter((record) => record.committeeId === ACTIVE)
    const members = months.flatMap((record) => record.fundGroups[0]!.members)
    expect(members.find((m) => m.status === 'marked-not-paid')).toMatchObject({
      paidAmount: null,
      dueAmount: 0,
    })
    expect(members.find((m) => m.paidAmount === 300)).toMatchObject({ dueAmount: 200 })
    const voluntary = findVoluntaryRecord('vc-1')!.fundGroups[0]!.members
    expect(voluntary.map((m) => m.status)).toEqual(['paid', 'marked-not-paid', 'paid'])
    expect(voluntary[2]).toMatchObject({ paidAmount: 0 })
  })
})

describe('collection settings mock routes', () => {
  const SETTINGS = '/settings'

  it('returns the amount and whether it can still be set', () => {
    expect(call(`${SETTINGS}?committeeId=${ACTIVE}`)).toMatchObject({
      status: 200,
      data: { committeeId: ACTIVE, monthlyAmountPerMember: 500, editable: false },
    })
    expect(call(`${SETTINGS}?committeeId=${UPCOMING}`).data).toEqual({
      committeeId: UPCOMING,
      monthlyAmountPerMember: null,
      editable: true,
      updatedOn: null,
      updatedByName: null,
    })
    expect(call(SETTINGS).status).toBe(400)
    expect(call(`${SETTINGS}?committeeId=nope`).status).toBe(404)
  })

  it('saves only for an upcoming committee', () => {
    const res = call(SETTINGS, 'PUT', { committeeId: UPCOMING, monthlyAmountPerMember: 600 })
    expect(res).toMatchObject({
      status: 200,
      data: { monthlyAmountPerMember: 600, editable: true },
    })
    expect(
      call(SETTINGS, 'PUT', { committeeId: ACTIVE, monthlyAmountPerMember: 600 }),
    ).toMatchObject({
      status: 409,
      data: {
        message: 'The monthly collection amount can only be set before committee 2026-2027 starts.',
      },
    })
    expect(call(SETTINGS, 'PUT', { committeeId: INACTIVE, monthlyAmountPerMember: 5 }).status).toBe(
      409,
    )
    expect(mockCollectionSettings[ACTIVE]!.monthlyAmountPerMember).toBe(500)
  })

  it('validates the amount', () => {
    const put = (body: Record<string, unknown>) => call(SETTINGS, 'PUT', body)
    expect(put({ committeeId: UPCOMING, monthlyAmountPerMember: 0 }).data.errors).toEqual({
      monthlyAmountPerMember: ['Amount must be greater than 0.'],
    })
    expect(put({ committeeId: UPCOMING, monthlyAmountPerMember: 1.234 }).status).toBe(400)
    expect(put({ monthlyAmountPerMember: 5 }).status).toBe(400)
  })
})

describe('committee summary mock route', () => {
  it('derives the totals from the listings, or returns 400/404', () => {
    const res = call(`/summary?committeeId=${ACTIVE}`)
    const months = call(`/monthly?committeeId=${ACTIVE}`).data as {
      collectedAmount: number | null
      status: string
    }[]
    const voluntary = call(`/voluntary?committeeId=${ACTIVE}`).data as {
      collectedAmount: number
    }[]
    const monthlyCollected = months.reduce((sum, m) => sum + (m.collectedAmount ?? 0), 0)
    const voluntaryCollected = voluntary.reduce((sum, v) => sum + v.collectedAmount, 0)
    expect(res).toMatchObject({
      status: 200,
      data: {
        monthlyCollected,
        monthsCompleted: months.filter((m) => m.status === 'completed').length,
        monthsListed: months.length,
        voluntaryCollected,
        voluntaryCount: voluntary.length,
        totalCollected: monthlyCollected + voluntaryCollected,
        // Seeded: Annual Fund in August (₹1,500) and on Temple Renovation (₹3,000)
        totalTransferred: 2500,
      },
    })
    expect(call('/summary').status).toBe(400)
    expect(call('/summary?committeeId=nope').status).toBe(404)
  })
})
