import { describe, it, expect } from 'vitest'
import { REQUEST_STATUS_TABS } from './statusTabs'

describe('REQUEST_STATUS_TABS', () => {
  it('lists All followed by every request status, in display order', () => {
    expect(REQUEST_STATUS_TABS.map((t) => t.value)).toEqual([
      'All',
      'Pending',
      'ConcernRaised',
      'Approved',
      'Cancelled',
    ])
  })

  it('gives each tab a label and a stable test id', () => {
    expect(REQUEST_STATUS_TABS.find((t) => t.value === 'ConcernRaised')).toEqual({
      value: 'ConcernRaised',
      title: 'Concern Raised',
      testId: 'filter-status-concernraised',
    })
  })
})
