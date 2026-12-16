import { describe, it, expect } from 'vitest'
import { formatModuleName, formatPermissionLabel } from './permissionLabels'

describe('permissionLabels', () => {
  it('splits module keys into spaced words', () => {
    expect(formatModuleName('RolesAndAccess')).toBe('Roles And Access')
    expect(formatModuleName('BirthdayGifts')).toBe('Birthday Gifts')
    expect(formatModuleName('MeetingMinutes')).toBe('Meeting Minutes')
    expect(formatModuleName('Dashboard')).toBe('Dashboard')
    expect(formatModuleName('Roles And Access')).toBe('Roles And Access')
    expect(formatModuleName('event_types')).toBe('event types')
  })

  it('maps permission keys to readable labels', () => {
    expect(formatPermissionLabel('READ')).toBe('Read')
    expect(formatPermissionLabel('delete')).toBe('Delete')
    expect(formatPermissionLabel('APPROVEREJECT')).toBe('Approve / Reject')
    expect(formatPermissionLabel('approve reject')).toBe('Approve / Reject')
    expect(formatPermissionLabel('APPROVE_REJECT')).toBe('Approve / Reject')
    expect(formatPermissionLabel('EXPORT_DATA')).toBe('Export data')
  })
})
