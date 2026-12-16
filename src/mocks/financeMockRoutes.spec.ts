import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { matchMockRoute } from './mockRegistry'
import {
  mockFundCollectionUsers,
  mockFundGroups,
  resetMockFundGroups,
} from './fixtures/fundGroup.fixture'
import {
  MOCK_ACTIVE_COMMITTEE_ID as ACTIVE,
  MOCK_INACTIVE_COMMITTEE_ID as INACTIVE,
  findMonthRecord,
  mockMonthlyCollections,
} from './fixtures/fundCollection.fixture'
import {
  findVoluntaryRecord,
  mockVoluntaryHistory,
  resetMockFundCollections,
} from './fixtures/voluntaryContribution.fixture'

const TODAY = new Date(2026, 10, 25)
type Res = { status: number; data: any } // eslint-disable-line @typescript-eslint/no-explicit-any
const call = (url: string, method = 'GET', body?: unknown) =>
  matchMockRoute(url, method, body) as Res

beforeEach(() => {
  resetMockFundGroups()
  resetMockFundCollections(TODAY)
})
afterAll(() => resetMockFundCollections())

describe('fund group mock routes', () => {
  const payload = (overrides: Record<string, unknown> = {}) => ({
    name: 'Sports Fund',
    description: '',
    // Users in no seeded fund group
    selectedUsers: ['u8', 'u9'],
    coordinatorId: 'u9',
    ...overrides,
  })

  it('lists users and global groups', () => {
    expect(call('/users')).toMatchObject({ status: 200, data: mockFundCollectionUsers })
    const users = call('/users').data as { id: string; fundGroupId: string | null }[]
    expect(users.find((u) => u.id === 'u1')?.fundGroupId).toBe('fg-1')
    expect(users.find((u) => u.id === 'u8')?.fundGroupId).toBeNull()
    expect(call('/').data).toHaveLength(3)
  })

  it('filters groups by name, description or coordinator, case-insensitive and trimmed', () => {
    const names = (search: string) =>
      call(`/?search=${encodeURIComponent(search)}`).data.map((g: { name: string }) => g.name)
    expect(names('asha')).toEqual(['Annual Fund'])
    expect(names('  RELIEF ')).toEqual(['Emergency Relief'])
    expect(names('urgent')).toEqual(['Emergency Relief'])
    expect(names('nothing-like-this')).toEqual([])
    expect(call(`/?search=${'x'.repeat(101)}`).status).toBe(400)
  })

  it('requires a coordinator among the selected users', () => {
    expect(call('/', 'POST', payload({ coordinatorId: '' })).data.errors).toEqual({
      coordinatorId: ['Coordinator is required.'],
    })
    expect(call('/', 'POST', payload({ coordinatorId: 'u2' })).data.errors).toEqual({
      coordinatorId: ['Coordinator must be one of the selected users.'],
    })
  })

  it('returns history newest first, recording creates and edits with changed fields', () => {
    const created = call('/', 'POST', payload()).data
    call(`/${created.id}`, 'PUT', payload({ selectedUsers: ['u8'], coordinatorId: 'u8' }))
    const res = call(`/${created.id}/history`)
    expect(res.status).toBe(200)
    expect(res.data.data.map((e: { actionType: string }) => e.actionType)).toEqual([
      'Updated',
      'Created',
    ])
    expect(res.data.data[0].fieldChanges).toEqual([
      {
        fieldName: 'Members',
        previousValue: 'Divya Menon, Sameer Khan',
        currentValue: 'Divya Menon',
      },
      { fieldName: 'Coordinator', previousValue: 'Sameer Khan', currentValue: 'Divya Menon' },
    ])
    expect(call('/fg-1/history').data.data).toHaveLength(2)
    expect(call('/missing/history').status).toBe(404)
  })

  it('rejects users who belong to another fund group, on create and update', () => {
    expect(call('/', 'POST', payload({ selectedUsers: ['u8', 'u5'] }))).toMatchObject({
      status: 400,
      data: { errors: { selectedUsers: ['Ravi Kumar already belongs to another fund group.'] } },
    })
    const fg1 = payload({ name: 'Annual Fund', selectedUsers: ['u1', 'u3', 'u4', 'u2'] })
    expect(call('/fg-1', 'PUT', { ...fg1, coordinatorId: 'u4' }).status).toBe(400)
    // A group keeps its own members on update
    const same = payload({ name: 'Annual Fund', selectedUsers: ['u1', 'u3', 'u4'] })
    expect(call('/fg-1', 'PUT', { ...same, coordinatorId: 'u4' }).status).toBe(200)
  })

  it('gets a group with members, or 404', () => {
    expect(call('/fg-1')).toMatchObject({
      status: 200,
      data: { members: [{ id: 'u1' }, { id: 'u3' }, { id: 'u4' }], coordinator: { id: 'u4' } },
    })
    expect(call('/missing').status).toBe(404)
  })

  it('creates a group and rejects invalid payloads', () => {
    expect(call('/', 'POST', JSON.stringify(payload()))).toMatchObject({
      status: 201,
      data: { name: 'Sports Fund' },
    })
    expect(mockFundGroups).toHaveLength(4)
    expect(call('/', 'POST', payload({ name: 'annual fund' }))).toMatchObject({
      status: 400,
      data: { errors: { name: ['A fund group with this name already exists.'] } },
    })
    const invalid = call(
      '/',
      'POST',
      payload({ name: ' ', description: 'x'.repeat(501), selectedUsers: [], coordinatorId: 'u9' }),
    )
    expect(Object.keys(invalid.data.errors).sort()).toEqual([
      'coordinatorId',
      'description',
      'name',
      'selectedUsers',
    ])
    expect(call('/', 'POST', payload({ name: 'x'.repeat(101) })).data.errors.name).toEqual([
      'Name must be at most 100 characters.',
    ])
    expect(call('/', 'POST', 'not json').status).toBe(400)
  })

  it('updates a group, keeping its own name valid, or returns 400/404', () => {
    const own = payload({ name: 'Annual Fund', selectedUsers: ['u1', 'u8'], coordinatorId: 'u8' })
    expect(call('/fg-1', 'PUT', own)).toMatchObject({
      status: 200,
      data: { id: 'fg-1', selectedUsers: ['u1', 'u8'] },
    })
    expect(call('/fg-1', 'PUT', payload({ name: 'Youth Wing' })).status).toBe(400)
    expect(call('/missing', 'PUT', payload()).status).toBe(404)
  })

  it('deletes a group without collections, and returns 409/404 otherwise', () => {
    expect(call('/fg-2', 'DELETE').status).toBe(204)
    expect(mockFundGroups.some((g) => g.id === 'fg-2')).toBe(false)
    expect(call('/fg-1', 'DELETE')).toMatchObject({
      status: 409,
      data: { message: 'This fund group has recorded collections and cannot be deleted.' },
    })
    expect(call('/missing', 'DELETE').status).toBe(404)
  })
})

describe('monthly contribution mock routes', () => {
  it('lists bounded months newest first, every one generated automatically', () => {
    const active = call(`/monthly?committeeId=${ACTIVE}`)
    expect(active.data.map((m: { month: string }) => m.month)).toEqual([
      '2026-11',
      '2026-10',
      '2026-09',
      '2026-08',
      '2026-07',
      '2026-06',
      '2026-05',
      '2026-04',
    ])
    expect(Object.keys(active.data[0]).sort()).toEqual([
      'collectedAmount',
      'expectedAmount',
      'month',
      'pendingGroups',
      'status',
    ])
    expect(active.data.some((m: { status: string }) => m.status === 'not-generated')).toBe(false)
    expect(active.data[0]).toMatchObject({ status: 'not-collected', expectedAmount: 3500 })
    // Pending groups: 3 (not collected, twice), 1 (in progress) and none (completed)
    const all = ['Annual Fund', 'Emergency Relief', 'Youth Wing']
    expect(
      active.data
        .slice(0, 4)
        .map((m: { pendingGroups: { name: string }[] }) => m.pendingGroups.map((g) => g.name)),
    ).toEqual([all, all, ['Annual Fund'], []])
    expect(call(`/monthly?committeeId=${INACTIVE}`).data).toHaveLength(12)
    // The upcoming committee has no months yet
    expect(call('/monthly?committeeId=committee-2027').data).toEqual([])
    expect(call('/monthly?committeeId=committee-2030').status).toBe(404)
    expect(call('/monthly').status).toBe(400)
  })

  it('returns month details, or 400/404', () => {
    expect(call(`/monthly/2026-09?committeeId=${ACTIVE}`)).toMatchObject({
      status: 200,
      data: { month: '2026-09', status: 'in-progress', committee: { id: ACTIVE } },
    })
    expect(call(`/monthly/2026-11?committeeId=${ACTIVE}`).data.fundGroups).toHaveLength(3)
    expect(call(`/monthly/2026-12?committeeId=${ACTIVE}`).status).toBe(404)
    expect(call(`/monthly/2025-01?committeeId=${ACTIVE}`).status).toBe(404)
    expect(call('/monthly/2026-10').status).toBe(400)
    expect(call('/monthly/2026-10?committeeId=nope').status).toBe(404)
  })

  it('has no generate endpoint', () => {
    const url = '/monthly/2026-11/generate'
    expect(matchMockRoute(url, 'POST', { committeeId: ACTIVE })).toBeUndefined()
  })

  const memberUrl = (month: string, fg = 'fg-1', member = 'u1') =>
    `/monthly/${month}/fund-groups/${fg}/members/${member}`
  const amount = (overrides: Record<string, unknown> = {}) => ({
    committeeId: ACTIVE,
    amount: 450.5,
    paidOn: '2026-10-10',
    ...overrides,
  })

  it('adds, edits and deletes a member amount and recomputes totals', () => {
    expect(call(memberUrl('2026-10'), 'PUT', amount())).toMatchObject({
      status: 200,
      data: { memberId: 'u1', paidAmount: 450.5, paidOn: '2026-10-10', status: 'paid' },
    })
    expect(call(`/monthly?committeeId=${ACTIVE}`).data[1]).toMatchObject({
      status: 'in-progress',
      collectedAmount: 450.5,
    })
    expect(call(memberUrl('2026-10'), 'PUT', amount({ amount: 500 })).data.paidAmount).toBe(500)
    expect(call(`${memberUrl('2026-10')}?committeeId=${ACTIVE}`, 'DELETE').status).toBe(204)
    expect(findMonthRecord(ACTIVE, '2026-10')!.fundGroups[0]!.members[0]).toMatchObject({
      paidAmount: null,
      status: 'pending',
    })
    expect(call(`${memberUrl('2026-10')}?committeeId=${ACTIVE}`, 'DELETE').status).toBe(404)
  })

  it('validates amounts and paid dates', () => {
    const errorsFor = (overrides: Record<string, unknown>) =>
      Object.keys(call(memberUrl('2026-10'), 'PUT', amount(overrides)).data.errors ?? {})
    expect(errorsFor({ amount: 0 })).toEqual(['amount'])
    expect(errorsFor({ amount: -5 })).toEqual(['amount'])
    expect(errorsFor({ amount: 10.123 })).toEqual(['amount'])
    expect(errorsFor({ amount: 10.1 })).toEqual([])
    expect(errorsFor({ paidOn: '' })).toEqual(['paidOn'])
    expect(errorsFor({ paidOn: '2026-11-26' })).toEqual(['paidOn'])
  })

  it('returns 404 for a month without a record or an unknown member, and 409 when Inactive', () => {
    const record = findMonthRecord(ACTIVE, '2026-11')!
    mockMonthlyCollections.splice(mockMonthlyCollections.indexOf(record), 1)
    expect(call(memberUrl('2026-11'), 'PUT', amount()).status).toBe(404)
    expect(call(memberUrl('2026-10', 'fg-1', 'u9'), 'PUT', amount()).status).toBe(404)
    expect(call(memberUrl('2026-12'), 'PUT', amount()).status).toBe(404)
    expect(call(memberUrl('2026-02'), 'PUT', amount({ committeeId: INACTIVE })).status).toBe(409)
    expect(call(`${memberUrl('2026-02')}?committeeId=${INACTIVE}`, 'DELETE').status).toBe(409)
  })
})

describe('voluntary contribution mock routes', () => {
  const create = (body: Record<string, unknown>) =>
    call('/voluntary', 'POST', { committeeId: ACTIVE, description: '', ...body })

  it('lists a committee’s contributions newest first with status, or 400/404', () => {
    const res = call(`/voluntary?committeeId=${ACTIVE}`)
    expect(res.data.map((v: { name: string; status: string }) => [v.name, v.status])).toEqual([
      ['Temple Renovation', 'completed'],
      ['Flood Relief', 'in-progress'],
      ['Book Drive', 'not-collected'],
    ])
    expect(res.data[0]).not.toHaveProperty('fundGroups')
    expect(call('/voluntary').status).toBe(400)
    expect(call('/voluntary?committeeId=nope').status).toBe(404)
  })

  it('filters a committee’s contributions by name or description', () => {
    const names = (search: string) =>
      call(`/voluntary?committeeId=${ACTIVE}&search=${search}`).data.map(
        (v: { name: string }) => v.name,
      )
    expect(names('relief')).toEqual(['Flood Relief'])
    expect(names('BOOK%20drive')).toEqual(['Book Drive'])
    expect(names('diwali')).toEqual([])
    expect(call(`/voluntary?committeeId=${ACTIVE}&search=${'x'.repeat(101)}`).status).toBe(400)
  })

  it('creates with every fund group, lists it first and records history', () => {
    const res = create({ name: ' Medical Aid ' })
    expect(res).toMatchObject({
      status: 201,
      data: { name: 'Medical Aid', status: 'not-collected', collectedAmount: 0 },
    })
    expect(call(`/voluntary?committeeId=${ACTIVE}`).data[0].name).toBe('Medical Aid')
    expect(findVoluntaryRecord(res.data.id)!.fundGroups).toHaveLength(3)
    expect(mockVoluntaryHistory[res.data.id]).toHaveLength(1)
  })

  it('rejects invalid, duplicate, unknown and Inactive creates', () => {
    expect(create({ name: 'flood relief' }).data.errors.name).toEqual([
      'A voluntary contribution with this name already exists in this committee.',
    ])
    expect(create({ name: '' }).data.errors.name).toEqual(['Name is required.'])
    expect(create({ name: 'x'.repeat(101) }).status).toBe(400)
    expect(create({ name: 'Ok', description: 'x'.repeat(501) }).data.errors).toHaveProperty(
      'description',
    )
    expect(create({ name: 'Ok', committeeId: 'nope' }).data.errors).toHaveProperty('committeeId')
    expect(create({ name: 'Ok', committeeId: INACTIVE }).status).toBe(409)
  })

  it('updates, keeping its own name valid, and records the changed fields', () => {
    const res = call('/voluntary/vc-2', 'PUT', {
      committeeId: ACTIVE,
      name: 'Flood Relief',
      description: 'Updated',
    })
    expect(res).toMatchObject({ status: 200, data: { description: 'Updated' } })
    expect(mockVoluntaryHistory['vc-2']!.at(-1)!.fieldChanges).toEqual([
      {
        fieldName: 'Description',
        previousValue: 'Flood Relief drive for the committee year.',
        currentValue: 'Updated',
      },
    ])
    expect(call('/voluntary/vc-2', 'PUT', { name: 'Book Drive' }).status).toBe(400)
    expect(call('/voluntary/missing', 'PUT', { name: 'X' }).status).toBe(404)
    expect(call('/voluntary/vc-3', 'PUT', { name: 'X' }).status).toBe(409)
  })

  it('deletes only without recorded amounts and only for the Active committee', () => {
    expect(call('/voluntary/vc-1', 'DELETE')).toMatchObject({
      status: 409,
      data: { message: 'Delete the recorded amounts before deleting this contribution.' },
    })
    expect(call('/voluntary/vc-5', 'DELETE').status).toBe(204)
    expect(findVoluntaryRecord('vc-5')).toBeUndefined()
    expect(call('/voluntary/vc-4', 'DELETE').status).toBe(409)
    expect(call('/voluntary/missing', 'DELETE').status).toBe(404)
  })

  it('returns details with the committee and groups, or 404', () => {
    expect(call('/voluntary/vc-3')).toMatchObject({
      status: 200,
      data: { name: 'Diwali Celebration', status: 'completed', committee: { id: INACTIVE } },
    })
    expect(call('/voluntary/vc-3').data.fundGroups[0].expectedAmount).toBeNull()
    expect(call('/voluntary/missing').status).toBe(404)
  })

  it('returns history newest first in the ApiResponse shape, or 404', () => {
    const res = call('/voluntary/vc-1/history')
    expect(res.data.succeeded).toBe(true)
    expect(res.data.data.map((e: { actionType: string }) => e.actionType)).toEqual([
      'Updated',
      'Created',
    ])
    expect(call('/voluntary/missing/history').status).toBe(404)
  })

  it('adds and deletes member amounts with history, and 409 for Inactive', () => {
    const url = '/voluntary/vc-5/fund-groups/fg-1/members/u1'
    expect(
      call(url, 'PUT', { committeeId: ACTIVE, amount: 1000, paidOn: '2026-11-25' }),
    ).toMatchObject({ status: 200, data: { paidAmount: 1000, status: 'paid' } })
    expect(call('/voluntary/vc-5').data).toMatchObject({
      status: 'in-progress',
      collectedAmount: 1000,
    })
    expect(call(url, 'PUT', { committeeId: ACTIVE, amount: 0, paidOn: '2026-11-25' }).status).toBe(
      400,
    )
    expect(call(url, 'DELETE').status).toBe(204)
    expect(call(url, 'DELETE').status).toBe(404)
    expect(mockVoluntaryHistory['vc-5']!.map((e) => e.description)).toEqual([
      'Created voluntary contribution Book Drive',
      'Recorded amount for member u1',
      'Removed amount for member u1',
    ])
    const inactive = '/voluntary/vc-3/fund-groups/fg-1/members/u1'
    expect(call(inactive, 'DELETE').status).toBe(409)
    expect(call('/voluntary/missing/fund-groups/fg-1/members/u1', 'DELETE').status).toBe(404)
  })
})
