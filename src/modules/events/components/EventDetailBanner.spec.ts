import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import EventDetailBanner from './EventDetailBanner.vue'
import type { Event } from '@/modules/events/types/event.types'

const event = (extra: Partial<Event> = {}): Event =>
  ({ id: 'e1', name: 'Communication', status: 'Scheduled', ...extra }) as Event

const mountBanner = (extra: Partial<Event> = {}) =>
  mount(EventDetailBanner, {
    props: { event: event(extra) },
    global: { stubs: { SectionCard: { template: '<div><slot /></div>' } } },
  })

describe('EventDetailBanner', () => {
  it("shows the event's uploaded cover image", () => {
    const wrapper = mountBanner({ imageUrl: 'https://cdn.example.org/cover.jpg' })
    const img = wrapper.get('[data-testid="event-detail-banner-image"]')
    expect(img.attributes('src')).toBe('https://cdn.example.org/cover.jpg')
    expect(wrapper.find('[data-testid="event-detail-banner-default"]').exists()).toBe(false)
  })

  it('falls back to the design artwork without a cover image', () => {
    const wrapper = mountBanner({ imageUrl: '' })
    expect(wrapper.find('[data-testid="event-detail-banner-image"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="event-detail-banner-default"]').exists()).toBe(true)
  })

  it('falls back to the design artwork when the cover image fails to load', async () => {
    const wrapper = mountBanner({ imageUrl: 'https://cdn.example.org/missing.jpg' })
    await wrapper.get('[data-testid="event-detail-banner-image"]').trigger('error')
    expect(wrapper.find('[data-testid="event-detail-banner-image"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="event-detail-banner-default"]').exists()).toBe(true)
  })
})
