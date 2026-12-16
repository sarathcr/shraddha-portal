import { describe, it, expect, vi, beforeEach, type MockInstance } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PrimeVue from 'primevue/config'
import ApprovalDetailView from './ApprovalDetailView.vue'
import RequestDetailView from './RequestDetailView.vue'
import { approvalService } from '@/modules/request-management/services/approvalService'
import { requestService } from '@/modules/request-management/services/requestService'
import type { ApprovalRequestDetailsDto } from '@/modules/request-management/types/request.api.types'
import type { RequestDto } from '@/modules/request-management/types/request.types'
import { toRequestView } from '@/modules/request-management/utils/requestMapper'
import { flushPromises, makeCancellation, makeHttpError } from '@/test/requestFactories'

/** What both detail screens show of an assignee and of a cancellation request. */

const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '102' } }),
  useRouter: () => ({ push: mockPush }),
}))

const mockAddToast = vi.fn()
vi.mock('primevue/usetoast', () => ({ useToast: () => ({ add: mockAddToast }) }))

const dto = (overrides: Partial<ApprovalRequestDetailsDto> = {}): ApprovalRequestDetailsDto => ({
  id: 102,
  title: 'Laptop Refresh',
  description: '<p>Body</p>',
  status: 'Pending',
  currentStageOrder: 1,
  createdByUserId: 101,
  createdByName: 'Alex Morgan',
  createdByEmail: 'user@shraddha.org',
  createdAt: '2026-10-18T11:00:00.000Z',
  completedAt: null,
  concernRecipient: null,
  cancellation: null,
  availableActions: [],
  stages: [
    {
      stageOrder: 1,
      stageName: 'Committee President',
      approverUserId: 12,
      approverName: 'Arun Menon',
      approverEmail: 'arun@example.org',
      status: 'Pending',
      isCurrent: true,
      actionDate: null,
      actionMessage: null,
    },
  ],
  history: [],
  ...overrides,
})

const view = (overrides: Partial<ApprovalRequestDetailsDto> = {}) => toRequestView(dto(overrides))

const reviewable = () =>
  view({
    cancellation: makeCancellation(),
    availableActions: ['ApproveCancellation', 'RejectCancellation'],
  })

const rejected = () =>
  makeCancellation({
    status: 'Rejected',
    reviewComment: '<p>Still <strong>needed</strong></p>',
    reviewedAt: '2026-11-27T09:00:00.000Z',
  })

const find = (wrapper: VueWrapper, testId: string) => wrapper.find(`[data-testid="${testId}"]`)

describe('cancellation and assignee on the detail screens', () => {
  let getRequestById: MockInstance<typeof requestService.getRequestById>
  let submitAction: MockInstance<typeof approvalService.submitAction>

  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    setActivePinia(createPinia())
    mockPush.mockReset()
    mockAddToast.mockReset()
    getRequestById = vi.spyOn(requestService, 'getRequestById')
    submitAction = vi.spyOn(approvalService, 'submitAction')
  })

  async function open(screen: typeof RequestDetailView, request: RequestDto) {
    getRequestById.mockResolvedValue(request)
    const wrapper = mount(screen, {
      global: {
        plugins: [PrimeVue],
        stubs: {
          AppDialog: {
            name: 'AppDialog',
            template: '<div v-if="visible"><slot /><slot name="footer" /></div>',
            props: ['visible', 'header'],
          },
        },
      },
    })
    await flushPromises()
    return wrapper
  }

  describe.each([
    ['Request Details', RequestDetailView],
    ['Approval Details', ApprovalDetailView],
  ])('%s', (_name, screen) => {
    it('shows the current stage approver of an open request', async () => {
      const wrapper = await open(screen, view())
      const field = find(wrapper, 'current-assignee')
      expect(field.text()).toContain('Arun Menon')
      expect(field.text()).toContain('arun@example.org')
      expect(field.element.parentElement!.className).toContain('sm:grid-cols-3')
    })

    it('shows the concern recipient', async () => {
      const concernRecipient = {
        userId: 101,
        name: 'Alex Morgan',
        email: 'user@shraddha.org',
        isRequester: true,
      }
      const wrapper = await open(screen, view({ status: 'ConcernRaised', concernRecipient }))
      expect(find(wrapper, 'current-assignee').text()).toContain('Alex Morgan')
    })

    it.each([
      ['an approved', { status: 'Approved' as const }],
      ['a cancelled', { status: 'Cancelled' as const }],
      ['an unassigned', { stages: [] }],
    ])('hides the assignee of %s request, filling the row', async (_case, overrides) => {
      const wrapper = await open(screen, view(overrides))
      expect(find(wrapper, 'current-assignee').exists()).toBe(false)
      expect(wrapper.text()).not.toContain('Current Assignee')
      expect(wrapper.html()).toContain('sm:grid-cols-2')
    })

    it('shows a pending cancellation: reviewer and a paused flow', async () => {
      const wrapper = await open(screen, view({ cancellation: makeCancellation() }))
      expect(find(wrapper, 'current-assignee').text()).toContain('Alex Morgan')
      expect(find(wrapper, 'flow-paused-badge').exists()).toBe(true)
      expect(find(wrapper, 'progress-paused').exists()).toBe(true)
      expect(wrapper.text()).toContain('Flow Paused')
      expect(wrapper.text()).not.toContain('Cancelled')
      expect(find(wrapper, 'approval-decision-panel').exists()).toBe(false)
      expect(find(wrapper, 'requester-resolution-panel').exists()).toBe(false)
    })

    it('does not pause the flow after a rejected cancellation', async () => {
      const wrapper = await open(screen, view({ cancellation: rejected() }))
      expect(find(wrapper, 'flow-paused-badge').exists()).toBe(false)
      expect(find(wrapper, 'progress-paused').exists()).toBe(false)
    })

    it('shows no cancellation UI for a response without the property', async () => {
      const response = dto()
      delete response.cancellation
      const wrapper = await open(screen, toRequestView(response))
      expect(wrapper.find('[data-testid^="cancellation-"]').exists()).toBe(false)
      expect(find(wrapper, 'flow-paused-badge').exists()).toBe(false)
    })
  })

  describe('requester review on Request Details', () => {
    const dialog = (wrapper: VueWrapper) =>
      wrapper
        .findAllComponents({ name: 'ConfirmDialog' })
        .find((d) => String(d.props('title')).endsWith('Cancellation'))!

    const type = (wrapper: VueWrapper, text: string) =>
      wrapper.get('[data-testid="cancellation-comment-editor"]').setValue(text)

    const press = async (wrapper: VueWrapper, testId: string) => {
      await find(wrapper, testId).trigger('click')
      await flushPromises()
    }

    const answer = async (wrapper: VueWrapper, event: 'confirm' | 'cancel') => {
      dialog(wrapper).vm.$emit(event)
      await flushPromises()
    }

    it('shows the approver and reason', async () => {
      const wrapper = await open(RequestDetailView, reviewable())
      const panel = find(wrapper, 'cancellation-review-panel')
      expect(panel.text()).toContain('HR Manager')
      expect(panel.text()).toContain('Sponsor withdrew')
    })

    it('neutralizes a malicious reason', async () => {
      const cancellation = makeCancellation({ reason: '<img src=x onerror="alert(1)">Why' })
      const request = view({ cancellation, availableActions: ['ApproveCancellation'] })
      const wrapper = await open(RequestDetailView, request)
      expect(find(wrapper, 'cancellation-review-reason').text()).toContain('Why')
      expect(wrapper.html()).not.toContain('onerror')
    })

    it('shows no review card without a review action', async () => {
      const wrapper = await open(RequestDetailView, view({ cancellation: makeCancellation() }))
      expect(find(wrapper, 'cancellation-review-panel').exists()).toBe(false)
    })

    it.each(['approve-cancellation-btn', 'reject-cancellation-btn'])(
      'requires a comment before %s opens a dialog',
      async (button) => {
        const wrapper = await open(RequestDetailView, reviewable())
        await type(wrapper, '   ')
        await press(wrapper, button)
        expect(find(wrapper, 'cancellation-validation-error').text()).toContain(
          'A comment is required',
        )
        expect(dialog(wrapper).props('visible')).toBe(false)
        expect(submitAction).not.toHaveBeenCalled()
      },
    )

    it('sends nothing and keeps the comment when the dialog is dismissed', async () => {
      const wrapper = await open(RequestDetailView, reviewable())
      await type(wrapper, 'Agreed')
      await press(wrapper, 'approve-cancellation-btn')
      await answer(wrapper, 'cancel')
      expect(dialog(wrapper).props('visible')).toBe(false)
      expect(submitAction).not.toHaveBeenCalled()
      expect(wrapper.get('textarea').element.value).toBe('Agreed')
    })

    it('approves once confirmed and shows the cancelled request on the same page', async () => {
      submitAction.mockResolvedValue(
        view({ status: 'Cancelled', cancellation: makeCancellation({ status: 'Approved' }) }),
      )
      const wrapper = await open(RequestDetailView, reviewable())
      await type(wrapper, 'Agreed')
      await press(wrapper, 'approve-cancellation-btn')
      expect(dialog(wrapper).props()).toMatchObject({
        visible: true,
        confirmLabel: 'Submit',
        confirmVariant: 'primary',
      })
      expect(submitAction).not.toHaveBeenCalled()
      await answer(wrapper, 'confirm')

      expect(submitAction).toHaveBeenCalledTimes(1)
      expect(submitAction).toHaveBeenCalledWith('102', {
        action: 'ApproveCancellation',
        message: '<p>Agreed</p>',
      })
      expect(mockAddToast).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: 'success',
          detail: 'Cancellation approved. The request has been cancelled.',
        }),
      )
      expect(find(wrapper, 'request-detail-status').text()).toBe('Cancelled')
      expect(find(wrapper, 'cancellation-review-panel').exists()).toBe(false)
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('rejects once confirmed and removes the review card', async () => {
      submitAction.mockResolvedValue(view({ cancellation: rejected() }))
      const wrapper = await open(RequestDetailView, reviewable())
      await type(wrapper, 'Still needed')
      await press(wrapper, 'reject-cancellation-btn')
      expect(dialog(wrapper).props()).toMatchObject({
        confirmLabel: 'Submit',
        confirmVariant: 'primary',
      })
      await answer(wrapper, 'confirm')

      expect(submitAction).toHaveBeenCalledWith('102', {
        action: 'RejectCancellation',
        message: '<p>Still needed</p>',
      })
      expect(mockAddToast).toHaveBeenCalledWith(
        expect.objectContaining({
          detail: 'Cancellation rejected. The approval flow continues.',
        }),
      )
      expect(find(wrapper, 'cancellation-review-panel').exists()).toBe(false)
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('shows loading and blocks both buttons while sending', async () => {
      submitAction.mockReturnValue(new Promise(() => {}))
      const wrapper = await open(RequestDetailView, reviewable())
      await type(wrapper, 'Agreed')
      await press(wrapper, 'approve-cancellation-btn')
      await answer(wrapper, 'confirm')
      for (const id of ['approve-cancellation-btn', 'reject-cancellation-btn']) {
        expect(find(wrapper, id).attributes('disabled')).toBeDefined()
      }
      const loading = wrapper
        .findAllComponents({ name: 'AppButton' })
        .filter((button) => button.props('loading'))
        .map((button) => button.props('label'))
      expect(loading).toEqual(['Approve'])
    })

    it.each([
      [500, 0],
      [403, 1],
      [422, 1],
    ])(
      'shows the API message on HTTP %i, keeping the comment (reloads: %i)',
      async (status, reloads) => {
        submitAction.mockRejectedValue(makeHttpError(status, 'Cannot review now.'))
        const wrapper = await open(RequestDetailView, reviewable())
        getRequestById.mockClear()
        await type(wrapper, 'Agreed')
        await press(wrapper, 'approve-cancellation-btn')
        await answer(wrapper, 'confirm')

        expect(mockAddToast).toHaveBeenCalledWith(
          expect.objectContaining({ severity: 'error', detail: 'Cannot review now.' }),
        )
        expect(getRequestById).toHaveBeenCalledTimes(reloads)
        expect(wrapper.get('textarea').element.value).toBe('Agreed')
      },
    )
  })
})
