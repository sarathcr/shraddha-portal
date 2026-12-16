import { describe, expect, it } from 'vitest'
import type { Committee } from '../types/committee.types'
import { filterCommittees, memberDesignation, sortCommittees } from './committeeList'

const c = (id: string, year: string, startDate: string, names: string[] = []): Committee => ({
  id,
  year,
  startDate,
  endDate: null,
  coreMembers: names.map((n, i) => ({ userId: `${id}-${i}`, userName: n })),
  executiveMembers: [],
  isActive: false,
})

describe('committeeList', () => {
  const list = [
    c('a', '2023', '2023-01-01'),
    c('b', '2025', '2025-01-01', ['Anita Rao']),
    c('d', '2024', '2024-01-01'),
  ]

  it('orders newest first and does not mutate input', () => {
    expect(sortCommittees(list).map((x) => x.year)).toEqual(['2025', '2024', '2023'])
    expect(list.map((x) => x.year)).toEqual(['2023', '2025', '2024'])
  })

  it('breaks year ties by start date descending', () => {
    const tied = [c('x', '2025', '2025-01-01'), c('y', '2025', '2025-06-01')]
    expect(sortCommittees(tied).map((x) => x.id)).toEqual(['y', 'x'])
  })

  it('filters by year or member name case-insensitively', () => {
    expect(filterCommittees(list, '2025').map((x) => x.id)).toEqual(['b'])
    expect(filterCommittees(list, 'ANITA').map((x) => x.id)).toEqual(['b'])
    expect(filterCommittees(list, 'zzz')).toEqual([])
    expect(filterCommittees(list, '  ')).toBe(list)
  })

  it('maps designations and tolerates missing roles', () => {
    expect(memberDesignation({ userId: '1', roles: [{ role: 'President', roleId: '1' }] })).toBe(
      'President',
    )
    expect(memberDesignation({ userId: '2' })).toBe('')
    expect(memberDesignation({ userId: '3', role: 'AssistantTreasurer' })).toBe(
      'Assistant Treasurer',
    )
    expect(memberDesignation({ userId: '4', role: 'ExecutiveCommitteeMember' })).toBe(
      'Executive Committee Member',
    )
  })
})
