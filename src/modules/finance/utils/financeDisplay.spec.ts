import { describe, expect, it } from 'vitest'
import {
  collectionStatusBadge,
  formatAmount,
  formatCurrency,
  formatMonth,
  formatPendingGroups,
  transferStatusBadge,
  formatRupees,
  memberStatusBadge,
} from './collectionDisplay'
import { fundGroupCardMapper } from './fundGroupCardMapper'
import { monthCardMapper } from './monthCardMapper'
import { voluntaryCardMapper } from './voluntaryCardMapper'
import {
  committeePeriodLabel,
  committeeStatusLabel,
  committeeStatusTone,
  amountLockedNotice,
  earliestUpcomingCommittee,
  inactiveCommitteeNotice,
  isUpcomingCommittee,
} from './committeeDisplay'

describe('collection display helpers', () => {
  it('formats INR amounts and months', () => {
    expect(formatCurrency(2500)).toBe('₹2,500')
    expect(formatCurrency(150000)).toBe('₹1,50,000')
    expect(formatRupees(1000)).toBe('₹1,000.00')
    expect(formatCurrency(450.5)).toBe('₹450.5')
    expect([formatAmount(null), formatAmount(10)]).toEqual(['—', '₹10'])
    expect(formatMonth('2026-03')).toBe('March 2026')
    expect(formatMonth('oops')).toBe('oops')
  })

  it('formats pending groups as the first name and +N, None or a dash', () => {
    const group = (name: string) => ({ name })
    expect(formatPendingGroups(null)).toBe('—')
    expect(formatPendingGroups([])).toBe('None')
    expect(formatPendingGroups([group('Annual Fund')])).toBe('Annual Fund')
    expect(
      formatPendingGroups([group('Annual Fund'), group('Emergency Relief'), group('Sports Fund')]),
    ).toBe('Annual Fund +2')
  })

  it('maps marked-as-paid and transfer statuses to badges', () => {
    expect(memberStatusBadge('marked-paid')).toEqual({ label: 'Marked as paid', tone: 'brand' })
    expect(memberStatusBadge('marked-not-paid')).toEqual({ label: 'Not Paid', tone: 'danger' })
    expect(memberStatusBadge('mystery' as never).label).toBe('Unknown')
    expect(transferStatusBadge('not-transferred')).toEqual({
      label: 'Not transferred',
      tone: 'neutral',
    })
    expect(transferStatusBadge('transferred')).toEqual({ label: 'Transferred', tone: 'success' })
  })

  it('maps collection and member statuses to badges', () => {
    expect(collectionStatusBadge('not-collected')).toEqual({
      label: 'Not collected',
      tone: 'danger',
    })
    // An unknown status, e.g. `not-generated` from an older API, gets a neutral badge
    expect(collectionStatusBadge('not-generated' as never)).toEqual({
      label: 'Unknown',
      tone: 'neutral',
    })
    expect(collectionStatusBadge('in-progress')).toEqual({ label: 'In progress', tone: 'warning' })
    expect(collectionStatusBadge('completed')).toEqual({ label: 'Completed', tone: 'success' })
    expect(memberStatusBadge('paid').label).toBe('Paid')
    expect(memberStatusBadge('pending')).toEqual({ label: 'Pending', tone: 'warning' })
  })

  it('describes the committee', () => {
    const committee = {
      id: 'c',
      year: '2025',
      startDate: '2025-01-01',
      endDate: '2025-12-31',
      isActive: false,
    }
    expect(committeePeriodLabel(committee)).toBe('Jan 1, 2025 – Dec 31, 2025')
    expect([committeeStatusLabel(committee), committeeStatusTone(committee)]).toEqual([
      'Inactive',
      'neutral',
    ])
    expect(committeeStatusLabel({ ...committee, isActive: true })).toBe('Active')
    expect(inactiveCommitteeNotice(committee)).toBe(
      'Committee 2025 is inactive. Its contributions are view-only.',
    )
  })
})

describe('card mappers', () => {
  it('maps a fund group', () => {
    const card = fundGroupCardMapper(
      {
        id: 'fg-1',
        name: 'Annual Fund',
        description: '',
        selectedUsers: ['u1', 'u2'],
        coordinatorId: 'u2',
      },
      (id) => (id ? 'Asha Nair' : 'Not assigned'),
    )
    expect(card).toMatchObject({
      title: 'Annual Fund',
      emptyDescription: 'No description',
      avatar: { kind: 'fund-group' },
      meta: [
        { key: 'members', value: '2' },
        { key: 'coordinator', value: 'Asha Nair' },
      ],
    })
  })

  it('maps a month with the table fields, and dashes before generate', () => {
    const card = monthCardMapper({
      month: '2026-03',
      expectedAmount: 2500,
      collectedAmount: 2000,
      pendingGroups: [
        { id: 'fg-1', name: 'Annual Fund' },
        { id: 'fg-2', name: 'Emergency Relief' },
      ],
      status: 'in-progress',
    })
    expect(card).toMatchObject({
      title: 'March 2026',
      avatar: { icon: 'pi pi-calendar' },
      status: { label: 'In progress', tone: 'warning' },
    })
    expect(card.meta!.map((m) => [m.label, m.value])).toEqual([
      ['Collected', '₹2,000'],
      ['Pending Groups', 'Annual Fund +1'],
    ])
    // Totals the API has not populated yet render as `—`
    const unpopulated = monthCardMapper({
      month: '2026-04',
      expectedAmount: null,
      collectedAmount: null,
      pendingGroups: null,
      status: 'not-collected',
    })
    expect(unpopulated.meta!.map((m) => m.value)).toEqual(['—', '—'])
  })

  it('maps a voluntary contribution with status, Created On and Collected', () => {
    const card = voluntaryCardMapper({
      id: 'vc-1',
      committeeId: 'c',
      name: 'Flood Relief',
      description: 'Help',
      createdOn: '2026-08-02T09:30:00Z',
      collectedAmount: 3000,
      status: 'not-collected',
    })
    expect(card).toMatchObject({
      title: 'Flood Relief',
      avatar: { kind: 'contribution' },
      status: { label: 'Not collected', tone: 'danger' },
    })
    expect(card.meta!.map((m) => [m.label, m.value])).toEqual([
      ['Created On', 'Aug 2, 2026'],
      ['Collected', '₹3,000'],
    ])
  })
})

describe('upcoming committees', () => {
  const committee = (id: string, startDate: string | null) => ({
    id,
    year: id,
    startDate,
    endDate: null,
    isActive: false,
  })
  const today = new Date(2026, 10, 26)

  it('is upcoming only when it starts after today', () => {
    expect(isUpcomingCommittee(committee('a', '2026-11-27'), today)).toBe(true)
    expect(isUpcomingCommittee(committee('a', '2026-11-26'), today)).toBe(false)
    expect(isUpcomingCommittee(committee('a', null), today)).toBe(false)
  })

  it('picks the earliest upcoming committee', () => {
    const list = [
      committee('2028', '2028-04-01'),
      committee('2027', '2027-04-01'),
      committee('2026', '2026-04-01'),
    ]
    expect(earliestUpcomingCommittee(list)?.id).toBe('2027')
    expect(earliestUpcomingCommittee([committee('2026', '2026-04-01')])).toBeUndefined()
  })

  it('explains why the amount is locked, with a hint when nothing is upcoming', () => {
    const active = committee('2026-2027', '2026-04-01')
    expect(amountLockedNotice(active, true)).toBe(
      'The monthly collection amount can only be set before committee 2026-2027 starts.',
    )
    expect(amountLockedNotice(active, false)).toBe(
      'The monthly collection amount can only be set before committee 2026-2027 starts. Create the next committee to set its amount.',
    )
  })
})
