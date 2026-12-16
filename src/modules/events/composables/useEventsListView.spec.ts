import { describe, expect, it } from 'vitest'
import { canCreateEventForCommittee, findCommitteeById } from './useEventsListView'

const committees = [
  { id: 'committee-active', isActive: true },
  { id: 'committee-inactive', isActive: false },
]

describe('inactive committee event actions', () => {
  it('finds the selected committee and enables active committees', () => {
    expect(findCommitteeById(committees, 'committee-active')?.isActive).toBe(true)
    expect(canCreateEventForCommittee(committees, 'committee-active')).toBe(true)
  })

  it('disables inactive and unknown committees', () => {
    expect(canCreateEventForCommittee(committees, 'committee-inactive')).toBe(false)
    expect(canCreateEventForCommittee(committees, 'committee-missing')).toBe(false)
  })
})
