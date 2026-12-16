import { describe, expect, it } from 'vitest'
import { eventFormSchema } from './eventSchema'

const validEvent = {
  name: 'Community Event',
  description: 'Community event description',
  eventTypeId: 'type-1',
  requestId: '',
  committeeId: 'committee-1',
  startTime: '09:00',
  endTime: '11:00',
  venue: 'Community Hall',
  startDate: new Date('2026-12-16T09:00:00'),
  endDate: new Date('2026-12-16T11:00:00'),
  status: 'Scheduled',
}

describe('eventFormSchema', () => {
  it('requires an end date', async () => {
    await expect(
      eventFormSchema.validate({ ...validEvent, endDate: null }, { abortEarly: false }),
    ).rejects.toThrow('End date is required')
  })

  it('requires an end time', async () => {
    try {
      await eventFormSchema.validate({ ...validEvent, endTime: '' }, { abortEarly: false })
      throw new Error('Expected validation to fail')
    } catch (error) {
      const validationError = error as { inner?: Array<{ path?: string; message: string }> }
      expect(
        validationError.inner?.some(
          (item) => item.path === 'endTime' && item.message === 'End time is required',
        ),
      ).toBe(true)
    }
  })

  it('requires an event type', async () => {
    await expect(
      eventFormSchema.validate({ ...validEvent, eventTypeId: '' }, { abortEarly: false }),
    ).rejects.toThrow('Select an event type')
  })

  it('accepts a valid end date and end time', async () => {
    await expect(eventFormSchema.validate(validEvent)).resolves.toMatchObject({
      endDate: validEvent.endDate,
      endTime: '11:00',
    })
  })
})
