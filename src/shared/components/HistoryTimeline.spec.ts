import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import HistoryTimeline from './HistoryTimeline.vue'
import type { HistoryEntry } from '@/shared/types/history.types'

const entry = (overrides: Partial<HistoryEntry> = {}): HistoryEntry => ({
  id: '1',
  action: 'Approved',
  user: 'Committee President',
  date: '2026-10-16T10:00:00Z',
  ...overrides,
})

const mountTimeline = (entries: HistoryEntry[], richDescription = false) =>
  mount(HistoryTimeline, { props: { entries, richDescription } })

describe('HistoryTimeline.vue', () => {
  it.each([
    ['Submitted', 'Submitted', 'pi-send', 'bg-semantic-success'],
    ['Approved', 'Approved', 'pi-check', 'bg-semantic-success'],
    ['ConcernRaised', 'Concern raised', 'pi-exclamation-triangle', 'bg-semantic-warning'],
    ['ConcernResolved', 'Concern resolved', 'pi-replay', 'bg-brand-primary'],
    ['Cancelled', 'Cancelled', 'pi-times', 'bg-semantic-error'],
    ['ApprovalRevoked', 'Approval revoked', 'pi-undo', 'bg-semantic-error'],
    [
      'CancellationRequested',
      'Cancellation requested',
      'pi-question-circle',
      'bg-semantic-warning',
    ],
    ['CancellationApproved', 'Cancellation approved', 'pi-ban', 'bg-semantic-error'],
    ['CancellationRejected', 'Cancellation rejected', 'pi-arrow-circle-right', 'bg-brand-primary'],
    ['Updated', 'Updated', 'pi-pencil', 'bg-brand-primary'],
  ])(
    'gives the %s approval action its own label, icon, and marker colour',
    (action, label, icon, tone) => {
      const wrapper = mountTimeline([entry({ action })])
      expect(wrapper.get('[data-testid="history-headline"]').text()).toBe(label)
      const marker = wrapper.get('[data-testid="history-marker"]')
      expect(marker.classes()).toContain(tone)
      expect(marker.find('i').classes()).toContain(icon)
    },
  )

  it('shows meta after the performer', () => {
    const wrapper = mountTimeline([entry({ meta: 'Stage 2: HR Review' })])
    expect(wrapper.get('[data-testid="history-performer"]').text()).toBe('by Committee President')
    expect(wrapper.get('[data-testid="history-meta"]').text()).toBe('• Stage 2: HR Review')
  })

  it('omits meta when the entry has none', () => {
    expect(mountTimeline([entry()]).find('[data-testid="history-meta"]').exists()).toBe(false)
  })

  it('renders a rich description as sanitized, formatted text', () => {
    const wrapper = mountTimeline(
      [
        entry({
          description:
            '<p>Approved as per <strong>policy</strong></p><img src=x onerror="alert(1)">',
        }),
      ],
      true,
    )
    const description = wrapper.get('[data-testid="history-description"]')
    expect(description.text()).toBe('Approved as per policy')
    expect(description.get('strong').text()).toBe('policy')
    expect(description.html()).not.toContain('onerror')
    expect(description.text()).not.toContain('<p>')
  })

  it('keeps plain descriptions as text by default', () => {
    const wrapper = mountTimeline([entry({ description: '<strong>literal</strong>' })])
    const description = wrapper.get('[data-testid="history-description"]')
    expect(description.find('strong').exists()).toBe(false)
    expect(description.text()).toBe('<strong>literal</strong>')
  })

  it('renders event image history as names without thumbnails', () => {
    const wrapper = mountTimeline([
      entry({
        action: 'Updated',
        changes: [
          {
            field: 'BannerImage',
            oldValue: 'https://cdn.example.com/old-banner.jpg',
            newValue: 'new-banner.jpg',
          },
        ],
      }),
    ])

    expect(wrapper.find('[data-testid="history-image-change"]').exists()).toBe(true)
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).toContain('old-banner.jpg')
    expect(wrapper.text()).toContain('new-banner.jpg')
  })
})
