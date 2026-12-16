import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import ApprovalProgressPanel from './ApprovalProgressPanel.vue'
import type { ApprovalStageDto } from '@/modules/request-management/types/request.types'

const stage = (overrides: Partial<ApprovalStageDto>): ApprovalStageDto => ({
  id: `stg-${overrides.sequence}`,
  sequence: 1,
  title: 'Stage',
  approverUserId: 1,
  approverName: 'Approver',
  approverEmail: 'approver@shraddha.org',
  status: 'Upcoming',
  ...overrides,
})

const stages: ApprovalStageDto[] = [
  stage({ sequence: 2, title: 'HR Review', status: 'Active' }),
  stage({ sequence: 1, title: 'President', status: 'Completed', comment: '<p>Looks good</p>' }),
  stage({ sequence: 3, title: 'Finance', status: 'Upcoming' }),
]

const mountPanel = (list = stages) =>
  mount(ApprovalProgressPanel, { props: { stages: list }, global: { plugins: [PrimeVue] } })

describe('ApprovalProgressPanel.vue', () => {
  it('lists stages in sequence order', () => {
    const rows = mountPanel().findAll('[data-testid^="timeline-stage-"]')
    expect(rows.map((r) => r.attributes('data-testid'))).toEqual([
      'timeline-stage-1',
      'timeline-stage-2',
      'timeline-stage-3',
    ])
  })

  it('shows how many stages are approved and the matching percentage', () => {
    const wrapper = mountPanel()
    expect(wrapper.get('[data-testid="progress-count"]').text()).toBe('1/3 approved')
    expect(wrapper.text()).toContain('33% complete')
  })

  it('numbers upcoming stages and draws no connector after the last one', () => {
    const wrapper = mountPanel()
    const markers = wrapper.findAll('[data-testid="timeline-marker"]')
    expect(markers[2]!.text()).toBe('3')
    expect(wrapper.findAll('[data-testid="timeline-connector"]')).toHaveLength(2)
  })

  it('shows every stage comment in the same style', () => {
    const wrapper = mountPanel([
      stage({ sequence: 1, status: 'Completed', comment: '<p>Looks good</p>' }),
      stage({ sequence: 2, status: 'ConcernRaised', comment: '<p>Budget missing</p>' }),
    ])
    expect(wrapper.get('[data-testid="stage-comment-1"]').text()).toBe('Looks good')
    const concern = wrapper.get('[data-testid="stage-comment-2"]')
    expect(concern.text()).toBe('Budget missing')
    expect(concern.classes()).toEqual(wrapper.get('[data-testid="stage-comment-1"]').classes())
    expect(wrapper.find('.app-alert--warning').exists()).toBe(false)
  })

  it('reports completion once every stage is approved', () => {
    const wrapper = mountPanel([
      stage({ sequence: 1, status: 'Completed' }),
      stage({ sequence: 2, status: 'Completed' }),
    ])
    expect(wrapper.get('[data-testid="progress-count"]').text()).toBe('2/2 approved')
    expect(wrapper.text()).toContain('All stages approved')
  })
})
