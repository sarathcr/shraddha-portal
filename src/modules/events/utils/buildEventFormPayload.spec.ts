import { describe, expect, it } from 'vitest'
import { buildEventFormPayload } from './buildEventFormPayload'

const values = {
  name: 'Community Event',
  description: 'Description',
  committeeId: 'committee-1',
  eventTypeId: 'type-1',
  requestId: '',
  startTime: '09:00',
  endTime: '11:00',
  venue: 'Community Hall',
  startDate: new Date('2026-12-16T09:00:00Z'),
  endDate: new Date('2026-12-16T11:00:00Z'),
  status: 'Scheduled' as const,
  imageUrl: 'data:image/png;base64,event-image',
  identityImageFile: new File(['image'], 'event.png', { type: 'image/png' }),
  removeIdentityImage: false,
}

describe('buildEventFormPayload', () => {
  it('passes imageUrl and does not pass identityImageFile', () => {
    const payload = buildEventFormPayload(values, false, undefined, 'create', 'committee-1')

    expect(payload.imageUrl).toBe('data:image/png;base64,event-image')
    expect(payload).not.toHaveProperty('identityImageFile')
  })

  it('clears imageUrl when the banner image is removed', () => {
    const payload = buildEventFormPayload(
      { ...values, removeIdentityImage: true },
      false,
      undefined,
      'edit',
      'committee-1',
    )

    expect(payload.imageUrl).toBe('')
    expect(payload).not.toHaveProperty('removeIdentityImage')
  })

  it('sends the approved request start and end times separately', () => {
    const request = { id: '42', startTime: '14:00:00', endTime: '17:30:00', venue: 'Hall' }
    const payload = buildEventFormPayload(values, true, request, 'create', 'committee-1')

    expect(payload.startTime).toBe('14:00:00')
    expect(payload.endTime).toBe('17:30:00')
    expect(payload.startDate).toBe('2026-12-16T09:00:00.000Z')
    expect(payload.endDate).toBe('2026-12-16T11:00:00.000Z')
  })
})
