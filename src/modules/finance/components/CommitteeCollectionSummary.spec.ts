import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import CommitteeCollectionSummary from './CommitteeCollectionSummary.vue'
import { fundCollectionService } from '../services/fundCollectionService'
import type { CommitteeCollectionSummaryDto } from '../types/fundCollection.types'

vi.mock('../services/fundCollectionService', () => ({
  fundCollectionService: { getSummary: vi.fn() },
}))

const summary = (overrides: Partial<CommitteeCollectionSummaryDto> = {}) => ({
  committeeId: 'c-2026',
  monthlyCollected: 18000,
  monthsCompleted: 2,
  monthsListed: 3,
  voluntaryCollected: 7500,
  voluntaryCount: 2,
  totalCollected: 25500,
  totalTransferred: 20000,
  ...overrides,
})

const mountSummary = (committeeId: string | null = 'c-2026') =>
  mount(CommitteeCollectionSummary, {
    props: { committeeId },
    global: {
      stubs: {
        AppSkeleton: { template: '<div class="skeleton" />' },
        AppAlert: {
          props: ['message'],
          template: '<div class="alert">{{ message }}<slot name="actions" /></div>',
        },
        AppButton: { props: ['label'], template: '<button>{{ label }}</button>' },
      },
    },
  })

const cardText = (wrapper: ReturnType<typeof mountSummary>, key: string) =>
  wrapper.get(`[data-testid="summary-${key}"]`).text()

describe('CommitteeCollectionSummary', () => {
  beforeEach(() => vi.mocked(fundCollectionService.getSummary).mockReset())

  it('shows three cards in order with amounts and subtitles', async () => {
    vi.mocked(fundCollectionService.getSummary).mockResolvedValue(summary())
    const wrapper = mountSummary()
    expect(wrapper.findAll('.skeleton')).toHaveLength(3)
    await flushPromises()
    expect(
      wrapper.findAll('[data-testid^="summary-"]').map((c) => c.attributes('data-testid')),
    ).toEqual(['summary-monthly', 'summary-voluntary', 'summary-total'])
    expect(cardText(wrapper, 'monthly')).toContain('Monthly Contributions')
    expect(cardText(wrapper, 'monthly')).toContain('₹18,000.00')
    expect(cardText(wrapper, 'monthly')).toContain('2 of 3 months completed')
    expect(cardText(wrapper, 'voluntary')).toContain('₹7,500.00')
    expect(cardText(wrapper, 'voluntary')).toContain('2 contributions')
    expect(cardText(wrapper, 'total')).toContain('₹25,500.00')
    expect(cardText(wrapper, 'total')).toContain('₹20,000.00 transferred to treasurer')
    expect(wrapper.get('[data-testid="committee-summary"]').classes()).toEqual(
      expect.arrayContaining(['grid-cols-1', 'sm:grid-cols-2', 'lg:grid-cols-3']),
    )
  })

  it('shows ₹0.00 and singular labels for an empty year', async () => {
    vi.mocked(fundCollectionService.getSummary).mockResolvedValue(
      summary({
        monthlyCollected: 0,
        monthsCompleted: 0,
        monthsListed: 1,
        voluntaryCollected: 0,
        voluntaryCount: 1,
        totalCollected: 0,
        totalTransferred: 0,
      }),
    )
    const wrapper = mountSummary()
    await flushPromises()
    expect(cardText(wrapper, 'monthly')).toContain('₹0.00')
    expect(cardText(wrapper, 'monthly')).toContain('0 of 1 month completed')
    expect(cardText(wrapper, 'voluntary')).toContain('1 contribution')
  })

  it('reloads only when the committee changes', async () => {
    vi.mocked(fundCollectionService.getSummary).mockResolvedValue(summary())
    const wrapper = mountSummary()
    await flushPromises()
    await wrapper.setProps({ committeeId: 'c-2026' })
    expect(fundCollectionService.getSummary).toHaveBeenCalledTimes(1)
    await wrapper.setProps({ committeeId: 'c-2025' })
    await flushPromises()
    expect(fundCollectionService.getSummary).toHaveBeenLastCalledWith('c-2025')
  })

  it('shows one inline error with Retry in place of the cards', async () => {
    vi.mocked(fundCollectionService.getSummary)
      .mockRejectedValueOnce(new Error('Down'))
      .mockResolvedValue(summary())
    const wrapper = mountSummary()
    await flushPromises()
    expect(wrapper.get('.alert').text()).toContain('Down')
    expect(wrapper.find('[data-testid="committee-summary"]').exists()).toBe(false)
    await wrapper.get('.alert button').trigger('click')
    await flushPromises()
    expect(cardText(wrapper, 'total')).toContain('₹25,500.00')
  })

  it('ignores a stale response after the committee changed', async () => {
    let resolveFirst: (value: CommitteeCollectionSummaryDto) => void = () => {}
    vi.mocked(fundCollectionService.getSummary)
      .mockImplementationOnce(() => new Promise((resolve) => (resolveFirst = resolve)))
      .mockResolvedValueOnce(summary({ committeeId: 'c-2025', totalCollected: 1 }))
    const wrapper = mountSummary()
    await wrapper.setProps({ committeeId: 'c-2025' })
    await flushPromises()
    resolveFirst(summary())
    await flushPromises()
    expect(cardText(wrapper, 'total')).toContain('₹1.00')
  })

  it('waits for a committee', () => {
    mountSummary(null)
    expect(fundCollectionService.getSummary).not.toHaveBeenCalled()
  })
})
