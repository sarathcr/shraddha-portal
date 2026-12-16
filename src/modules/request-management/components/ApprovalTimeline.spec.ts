import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ApprovalTimeline from './ApprovalTimeline.vue'
import PrimeVue from 'primevue/config'
import type { ApprovalStageDto } from '@/modules/request-management/types/request.types'

describe('ApprovalTimeline.vue', () => {
  const sampleStages: ApprovalStageDto[] = [
    {
      id: 'stg-1',
      sequence: 1,
      title: 'Committee President',
      approverUserId: 1,
      approverName: 'Committee President',
      approverEmail: 'president@shraddha.org',
      status: 'Completed',
      actionDate: '2026-10-16T10:00:00.000Z',
      comment: 'Approved by Committee President',
    },
    {
      id: 'stg-2',
      sequence: 2,
      title: 'HR Review',
      approverUserId: 1,
      approverName: 'HR Manager',
      approverEmail: 'hr@shraddha.org',
      status: 'Active',
    },
    {
      id: 'stg-3',
      sequence: 3,
      title: 'Finance Clearance',
      approverUserId: 1,
      approverName: 'Finance Controller',
      approverEmail: 'finance@shraddha.org',
      status: 'Upcoming',
    },
  ]

  function createWrapper(props = {}) {
    return mount(ApprovalTimeline, {
      props: {
        stages: sampleStages,
        ...props,
      },
      global: {
        plugins: [PrimeVue],
        stubs: {
          Tag: {
            template: '<span class="p-tag-stub">{{ value }}</span>',
            props: ['value', 'severity'],
          },
        },
      },
    })
  }

  it('renders all stages in sequential order with status and approvers', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('[data-testid="timeline-stage-1"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="timeline-stage-2"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="timeline-stage-3"]').exists()).toBe(true)

    const stage1Tag = wrapper.find('[data-testid="stage-tag-1"]')
    expect(stage1Tag.text()).toBe('Completed')

    const stage2Tag = wrapper.find('[data-testid="stage-tag-2"]')
    expect(stage2Tag.text()).toBe('Active')

    const stage3Tag = wrapper.find('[data-testid="stage-tag-3"]')
    expect(stage3Tag.text()).toBe('Upcoming')

    expect(wrapper.text()).toContain('Approved by Committee President')
  })

  it('handles stages with ConcernRaised and Cancelled statuses', () => {
    const customStages: ApprovalStageDto[] = [
      {
        id: 'stg-1',
        sequence: 1,
        title: 'Stage 1',
        approverUserId: 1,
        approverName: 'Approver 1',
        approverEmail: 'a1@test.com',
        status: 'ConcernRaised',
        actionDate: '2026-10-16T10:00:00.000Z',
        comment: 'Missing budget justification',
      },
      {
        id: 'stg-2',
        sequence: 2,
        title: 'Stage 2',
        approverUserId: 1,
        approverName: 'Approver 2',
        approverEmail: 'a2@test.com',
        status: 'Cancelled',
        actionDate: '2026-10-17T11:00:00.000Z',
        comment: 'Discontinued',
      },
    ]

    const wrapper = createWrapper({ stages: customStages })
    const alerts = wrapper.findAllComponents({ name: 'AppAlert' })
    expect(alerts.map((a) => [a.props('tone'), a.props('title')])).toEqual([
      ['warning', 'Concern Raised'],
      ['error', 'Cancellation Reason'],
    ])
    expect(alerts[0]!.text()).toContain('Missing budget justification')
    expect(alerts[1]!.text()).toContain('Discontinued')
  })

  it('contains no history list of its own', () => {
    const wrapper = createWrapper()
    expect(wrapper.text()).not.toContain('Audit Trail')
    expect(wrapper.find('[data-testid="history-comment"]').exists()).toBe(false)
    expect(Object.keys(wrapper.props())).toEqual(['stages'])
  })

  it('renders a connector under every stage except the last', () => {
    const wrapper = createWrapper()
    const rows = sampleStages.map((s) =>
      wrapper.get(`[data-testid="timeline-stage-${s.sequence}"]`),
    )
    expect(rows.map((r) => r.find('[data-testid="timeline-connector"]').exists())).toEqual([
      true,
      true,
      false,
    ])
    // Each connector sits in the marker column, directly under that row's marker
    const column = rows[0]!.get('[data-testid="timeline-marker"]').element.parentElement!
    expect(column.querySelector('[data-testid="timeline-connector"]')).not.toBeNull()
    expect(column.classList).toContain('items-center')
  })

  it('ends the connector at the milestone when every stage is complete', () => {
    const completed = sampleStages.map((s) => ({ ...s, status: 'Completed' as const }))
    const wrapper = createWrapper({ stages: completed })
    expect(wrapper.findAll('[data-testid="timeline-connector"]')).toHaveLength(3)
    const milestone = wrapper.get('[data-testid="timeline-completed-milestone"]')
    expect(milestone.find('[data-testid="timeline-connector"]').exists()).toBe(false)
  })

  it('renders completed milestone when all stages are completed', () => {
    const completedStages: ApprovalStageDto[] = sampleStages.map((s) => ({
      ...s,
      status: 'Completed',
      actionDate: '2026-10-18T10:00:00.000Z',
    }))

    const wrapper = createWrapper({ stages: completedStages })
    const milestone = wrapper.find('[data-testid="timeline-completed-milestone"]')
    expect(milestone.exists()).toBe(true)
    expect(milestone.text()).toContain('Workflow Complete')
    expect(milestone.text()).toContain(
      'All approval flow stages successfully completed and verified.',
    )
  })

  it('renders stage messages as formatted text, not literal tags', () => {
    const message = '<p>Approved as per <strong>policy</strong></p>'
    const wrapper = mount(ApprovalTimeline, {
      props: { stages: [{ ...sampleStages[0]!, comment: message }] },
      global: { plugins: [PrimeVue] },
    })
    const stageComment = wrapper.find('[data-testid="stage-comment-1"]')
    expect(stageComment.text()).toBe('Approved as per policy')
    expect(stageComment.find('strong').text()).toBe('policy')
    expect(wrapper.text()).not.toContain('<p>')
    expect(wrapper.text()).not.toContain('<strong>')
  })

  it('neutralizes scripts in messages', () => {
    const wrapper = mount(ApprovalTimeline, {
      props: {
        stages: [{ ...sampleStages[0]!, comment: '<img src=x onerror="alert(1)">Note' }],
        history: [],
      },
      global: { plugins: [PrimeVue] },
    })
    expect(wrapper.html()).not.toContain('onerror')
  })

  it('titles the timeline "Approval Progress"', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('h3').text()).toBe('Approval Progress')
    expect(wrapper.text()).not.toContain('Approval Pipeline')
  })
})
