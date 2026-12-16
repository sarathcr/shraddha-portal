import { describe, it, expect, vi, beforeEach, type MockInstance } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import PrimeVue from 'primevue/config'
import ApprovalDetailView from './ApprovalDetailView.vue'
import ApprovalDecisionPanel from '../components/ApprovalDecisionPanel.vue'
import { useAuthStore } from '@/core/auth/authStore'
import { approvalService } from '@/modules/request-management/services/approvalService'
import { requestService } from '@/modules/request-management/services/requestService'
import type {
  FundTransferDetailsDto,
  RequestDto,
} from '@/modules/request-management/types/request.types'
import {
  flushPromises,
  makeCancellation,
  makeHttpError,
  makeRequest,
  makeStage,
} from '@/test/requestFactories'

/** Unsigned JWT whose `sub` is the given user id (all the token reader needs). */
const tokenFor = (userId: number): string => `h.${btoa(JSON.stringify({ sub: String(userId) }))}.s`

const signInAs = (userId: number): void => {
  useAuthStore().accessToken = tokenFor(userId)
}

const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: () => ({
    params: { id: '102' },
  }),
  useRouter: () => ({
    push: mockPush,
  }),
}))

const mockAddToast = vi.fn()
vi.mock('primevue/usetoast', () => ({
  useToast: () => ({
    add: mockAddToast,
  }),
}))

const stage1Request = makeRequest({
  id: '101',
  currentStageSequence: 1,
  stages: [
    makeStage(),
    makeStage({
      id: 'stage-2',
      sequence: 2,
      title: 'HR Review',
      approverUserId: 13,
      approverName: 'HR Manager',
      approverEmail: 'hr@shraddha.org',
      status: 'Upcoming',
    }),
  ],
})

const concernForApprover = makeRequest({
  status: 'ConcernRaised',
  currentStageSequence: 1,
  availableActions: ['ResolveConcern', 'Cancel'],
  concernRecipient: {
    userId: 12,
    name: 'Committee President',
    email: 'president@shraddha.org',
    isRequester: false,
  },
  history: [
    {
      id: '1',
      stageSequence: 2,
      stageTitle: 'HR Review',
      actorName: 'HR Manager',
      actorEmail: 'hr@shraddha.org',
      action: 'ConcernRaised',
      comment: '<p>Budget code <em>missing</em></p>',
      timestamp: '2026-10-20T10:00:00.000Z',
    },
  ],
})

const approvedForFinalApprover = makeRequest({
  status: 'Approved',
  currentStageSequence: 3,
  availableActions: ['RevokeApproval'],
  stages: [
    makeStage({ status: 'Completed' }),
    makeStage({
      id: 'stage-2',
      sequence: 2,
      title: 'Finance',
      approverUserId: 15,
      approverName: 'Finance Controller',
      status: 'Completed',
    }),
  ],
})

const stage3 = makeStage({
  id: 'stage-3',
  sequence: 3,
  title: 'Secretary',
  approverUserId: 17,
  approverName: 'Secretary',
  status: 'Active',
})

const pendingAfterStage1 = makeRequest({
  status: 'Pending',
  currentStageSequence: 2,
  availableActions: [],
  stages: [
    makeStage({ status: 'Completed' }),
    makeStage({ id: 'stage-2', sequence: 2, approverUserId: 15, status: 'Active' }),
  ],
})

const pendingAfterStage2 = makeRequest({
  status: 'Pending',
  currentStageSequence: 3,
  availableActions: ['RevokeApproval'],
  stages: [
    makeStage({ status: 'Completed' }),
    makeStage({ id: 'stage-2', sequence: 2, approverUserId: 15, status: 'Completed' }),
    stage3,
  ],
})

const CONTROLS = {
  approve: '[data-testid="approve-request-btn"]',
  recontinue: '[data-testid="recontinue-flow-btn"]',
  editor: '[data-testid="approver-message-editor"]',
  panel: '[data-testid="approval-decision-panel"]',
}

const fundTransferRequest = (overrides: Partial<FundTransferDetailsDto> = {}): RequestDto =>
  makeRequest({
    title: 'Fund Transfer – Youth Wing – August 2026',
    requestKind: 'FundTransfer',
    availableActions: ['Approve', 'Cancel'],
    fundTransfer: {
      fundGroupName: 'Youth Wing',
      coordinatorName: 'Meera Iyer',
      collectionKind: 'monthly',
      collectionLabel: 'August 2026',
      committeeYear: '2026-2027',
      amount: 500,
      paidCount: 2,
      memberCount: 2,
      transferredByName: 'Arun Kumar',
      transferredOn: '2026-08-31T10:00:00Z',
      screenshotName: 'r.png',
      screenshotUrl: 'https://example.org/r.png',
      transferStatus: 'awaiting-approval',
      ...overrides,
    },
  })

describe('ApprovalDetailView.vue', () => {
  let getRequestById: MockInstance<typeof requestService.getRequestById>
  let submitAction: MockInstance<typeof approvalService.submitAction>

  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    setActivePinia(createPinia())
    signInAs(15) // the final-stage approver in the fixtures
    mockPush.mockReset()
    mockAddToast.mockReset()
    getRequestById = vi.spyOn(requestService, 'getRequestById')
    submitAction = vi.spyOn(approvalService, 'submitAction')
  })

  async function createWrapper(
    request: RequestDto = makeRequest(),
    extraStubs: Record<string, unknown> = {},
  ) {
    getRequestById.mockResolvedValue(request)
    const wrapper = mount(ApprovalDetailView, {
      global: {
        plugins: [PrimeVue],
        stubs: {
          AppSelect: {
            name: 'AppSelect',
            template: '<div class="select-stub" />',
            props: ['modelValue', 'options'],
            emits: ['update:modelValue'],
          },
          AppButton: {
            template:
              '<button class="app-button" :disabled="disabled" @click="$emit(\'click\', $event)"><slot>{{ label }}</slot></button>',
            props: ['label', 'disabled', 'loading', 'icon'],
          },
          // Rendered in place, so the dialog's fields can be reached without a teleport
          AppDialog: {
            name: 'AppDialog',
            template:
              '<div v-if="visible" class="dialog-stub" :data-testid="$attrs[\'data-testid\']"><slot /><slot name="footer" /></div>',
            props: ['visible', 'header'],
          },
          RichTextEditor: {
            name: 'RichTextEditor',
            template:
              '<div class="rich-text-stub"><textarea :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" /><span v-if="invalid" class="error">{{ errorMessage }}</span></div>',
            props: { modelValue: String, invalid: Boolean, errorMessage: String, image: Boolean },
          },
          ApprovalProgressPanel: {
            template: '<div class="timeline-stub" />',
            props: ['stages', 'history'],
          },
          ...extraStubs,
        },
      },
    })
    await flushPromises()
    return wrapper
  }

  const click = async (wrapper: Awaited<ReturnType<typeof createWrapper>>, selector: string) => {
    await wrapper.find(selector).trigger('click')
    await flushPromises()
  }

  type Wrapper = Awaited<ReturnType<typeof createWrapper>>

  const menuItems = (wrapper: Wrapper) => {
    const menu = wrapper.findComponent({ name: 'ActionMenu' })
    return menu.exists()
      ? (menu.props('items') as { label: string; disabled: boolean; command: () => void }[])
      : []
  }

  /** Chooses an item of the decision menu, as the popup menu would */
  const choose = async (wrapper: Wrapper, label: string) => {
    menuItems(wrapper)
      .find((item) => item.label === label)!
      .command()
    await flushPromises()
  }

  const CANCEL_DIALOG = {
    root: '[data-testid="cancel-request-dialog"]',
    reason: '[data-testid="cancel-reason-input"]',
    send: '[data-testid="cancel-dialog-send-btn"]',
    keep: '[data-testid="cancel-dialog-keep-btn"]',
  }

  /** Types a reason in the open Cancel Request dialog and sends it */
  const sendCancel = async (wrapper: Wrapper, reason: string) => {
    if (reason) await wrapper.get(CANCEL_DIALOG.reason).setValue(reason)
    await click(wrapper, CANCEL_DIALOG.send)
  }

  const CONCERN_DIALOG = {
    root: '[data-testid="raise-concern-dialog"]',
    reason: '[data-testid="concern-reason-input"]',
    send: '[data-testid="concern-dialog-send-btn"]',
  }

  /** Opens the Raise a Concern dialog, optionally picks a recipient and types a reason, then sends */
  const raiseConcern = async (
    wrapper: Awaited<ReturnType<typeof createWrapper>>,
    reason: string,
    pick?: (options: { sequence: number; isRequester?: boolean }[]) => unknown,
  ) => {
    await choose(wrapper, 'Raise Concern')
    if (pick) {
      const target = wrapper.findComponent({ name: 'AppSelect' })
      target.vm.$emit('update:modelValue', pick(target.props('options')))
      await wrapper.vm.$nextTick()
    }
    if (reason) await wrapper.get(CONCERN_DIALOG.reason).setValue(reason)
    await click(wrapper, CONCERN_DIALOG.send)
  }

  /** The buttons and editor on screen, then the items of the decision menu */
  const visibleControls = (wrapper: Awaited<ReturnType<typeof createWrapper>>) => [
    ...(Object.keys(CONTROLS) as (keyof typeof CONTROLS)[]).filter((key) =>
      wrapper.find(CONTROLS[key]).exists(),
    ),
    ...menuItems(wrapper).map((item) => `menu: ${item.label}`),
  ]

  it('renders read-only request context, timeline, and decision panel', async () => {
    const wrapper = await createWrapper()
    expect(wrapper.find('[data-testid="approval-detail-title"]').text()).toBe('Stage 2 Request')
    expect(wrapper.find('[data-testid="approval-request-description"]').html()).toContain(
      '<p>Stage 2 Description</p>',
    )
    expect(wrapper.find('.timeline-stub').exists()).toBe(true)
    expect(wrapper.find('input').exists()).toBe(false)
  })

  it('uses the full content width with no max-width container', async () => {
    const wrapper = await createWrapper()
    const root = wrapper.find('.approval-detail-view')
    expect(root.classes()).toContain('w-full')
    expect(root.classes()).not.toContain('max-w-5xl')
    expect(root.classes()).not.toContain('mx-auto')
  })

  it('titles the timeline "Approval Progress"', async () => {
    const wrapper = await createWrapper(makeRequest(), { ApprovalProgressPanel: false })
    expect(wrapper.text()).toContain('Approval Progress')
    expect(wrapper.text()).not.toContain('Approval Pipeline')
  })

  it('neutralizes a malicious description', async () => {
    const wrapper = await createWrapper(
      makeRequest({
        descriptionHtml: '<img src=x onerror="alert(1)"><a href="javascript:x()">l</a>',
      }),
    )
    const html = wrapper.find('[data-testid="approval-request-description"]').html()
    expect(html).not.toContain('onerror')
    expect(html).not.toContain('javascript:')
  })

  describe('controls follow availableActions', () => {
    it('shows decision controls to the current approver', async () => {
      const wrapper = await createWrapper()
      expect(visibleControls(wrapper)).toEqual([
        'approve',
        'editor',
        'panel',
        'menu: Raise Concern',
        'menu: Cancel Request',
      ])
    })

    it('shows only the content to a viewer with no actions on an open request', async () => {
      const wrapper = await createWrapper(makeRequest({ availableActions: [] }))
      expect(visibleControls(wrapper)).toEqual([])
      expect(wrapper.find('[data-testid="approval-request-description"]').exists()).toBe(true)
      expect(wrapper.find('.timeline-stub').exists()).toBe(true)
    })

    it('shows resolution controls to a stage concern recipient', async () => {
      const wrapper = await createWrapper(concernForApprover)
      expect(visibleControls(wrapper)).toEqual(['recontinue', 'editor', 'panel'])
    })

    it('shows only Re-continue to a requester recipient', async () => {
      const wrapper = await createWrapper({
        ...concernForApprover,
        availableActions: ['ResolveConcern'],
      })
      expect(visibleControls(wrapper)).toEqual(['recontinue', 'editor', 'panel'])
    })

    it('shows nothing to another viewer of a request with an open concern', async () => {
      const wrapper = await createWrapper({ ...concernForApprover, availableActions: [] })
      expect(visibleControls(wrapper)).toEqual([])
      expect(wrapper.find('[data-testid="concern-notification-banner"]').exists()).toBe(false)
    })

    it('shows a Fund Transfer as a card, with Approve Transfer and Reject Transfer in the menu', async () => {
      const wrapper = await createWrapper(fundTransferRequest())
      const card = wrapper.get('[data-testid="fund-transfer-card"]')
      expect(card.get('[data-testid="fund-transfer-amount"]').text()).toBe('₹500.00')
      expect(card.get('[data-testid="fund-transfer-status"]').text()).toBe('Awaiting Approval')
      const field = (key: string) => card.get(`[data-testid="fund-transfer-${key}"] dd`).text()
      expect(field('fund-group')).toBe('Youth Wing')
      expect(field('coordinator')).toBe('Meera Iyer')
      expect(field('collection')).toBe('August 2026')
      expect(field('collection-type')).toBe('Monthly')
      expect(field('committee')).toBe('2026-2027')
      expect(field('paid')).toBe('2 of 2 paid')
      expect(field('submitted')).toContain('Arun Kumar')
      // View screenshot opens a popup preview of the file, not a new tab
      const shot = card.get('[data-testid="fund-transfer-screenshot"]')
      expect(shot.attributes('target')).toBeUndefined()
      const preview = wrapper.findComponent({ name: 'ScreenshotPreviewDialog' })
      expect(preview.props()).toMatchObject({
        visible: false,
        url: 'https://example.org/r.png',
        name: 'r.png',
      })
      await shot.trigger('click')
      expect(preview.props('visible')).toBe(true)
      // No free-text description section
      expect(wrapper.find('[data-testid="approval-request-description"]').exists()).toBe(false)
      // Approve is relabelled, and Reject Transfer sits in the menu like the other decisions
      expect(wrapper.get('[data-testid="approve-request-btn"]').text()).toBe('Approve Transfer')
      expect(wrapper.find('[data-testid="reject-request-btn"]').exists()).toBe(false)
      expect(menuItems(wrapper).map((i) => i.label)).toEqual(['Reject Transfer'])
    })

    it('names a voluntary contribution as the collection', async () => {
      const wrapper = await createWrapper(
        fundTransferRequest({ collectionKind: 'voluntary', collectionLabel: 'Temple Renovation' }),
      )
      const card = wrapper.get('[data-testid="fund-transfer-card"]')
      expect(card.get('[data-testid="fund-transfer-collection"] dd').text()).toBe(
        'Temple Renovation',
      )
      expect(card.get('[data-testid="fund-transfer-collection-type"] dd').text()).toBe('Voluntary')
    })

    it('asks for a reason before rejecting a transfer, then sends Cancel', async () => {
      submitAction.mockResolvedValue(makeRequest({ status: 'Cancelled', availableActions: [] }))
      const wrapper = await createWrapper(fundTransferRequest())
      await choose(wrapper, 'Reject Transfer')
      expect(wrapper.find(CANCEL_DIALOG.root).exists()).toBe(true)
      await click(wrapper, CANCEL_DIALOG.send)
      expect(wrapper.find('[data-testid="cancel-reason-error"]').exists()).toBe(true)
      expect(submitAction).not.toHaveBeenCalled()
      await sendCancel(wrapper, 'Screenshot is unreadable')
      expect(submitAction).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ action: 'Cancel' }),
      )
    })

    it('keeps the description, Approve and Cancel Request on other requests', async () => {
      const wrapper = await createWrapper(makeRequest({ availableActions: ['Approve', 'Cancel'] }))
      expect(wrapper.find('[data-testid="fund-transfer-card"]').exists()).toBe(false)
      expect(wrapper.find('[data-testid="approval-request-description"]').exists()).toBe(true)
      expect(wrapper.get('[data-testid="approve-request-btn"]').text()).toBe('Approve')
      expect(wrapper.find('[data-testid="reject-request-btn"]').exists()).toBe(false)
      expect(menuItems(wrapper).map((i) => i.label)).toEqual(['Cancel Request'])
    })

    it('offers Revoke to the final approver', async () => {
      const wrapper = await createWrapper(approvedForFinalApprover)
      expect(visibleControls(wrapper)).toEqual(['menu: Revoke Approval'])
    })

    it('offers no Revoke to an earlier approver of an approved request', async () => {
      signInAs(12)
      const wrapper = await createWrapper(approvedForFinalApprover)
      expect(visibleControls(wrapper)).toEqual([])
      expect(wrapper.text()).toContain('Workflow Concluded')
    })

    it('offers Revoke to an approver whose next stage has not acted yet', async () => {
      signInAs(12)
      const wrapper = await createWrapper(pendingAfterStage1)
      expect(visibleControls(wrapper)).toEqual(['menu: Revoke Approval'])
    })

    it('withdraws Revoke from the first approver once the second has approved', async () => {
      signInAs(12)
      const wrapper = await createWrapper(pendingAfterStage2)
      expect(visibleControls(wrapper)).toEqual([])
    })

    it('offers Revoke to the second approver after approving, while stage 3 is pending', async () => {
      signInAs(15)
      const wrapper = await createWrapper(pendingAfterStage2)
      expect(visibleControls(wrapper)).toEqual(['menu: Revoke Approval'])
    })

    it('shows the concluded notice on a cancelled request', async () => {
      const wrapper = await createWrapper(
        makeRequest({ status: 'Cancelled', availableActions: [] }),
      )
      expect(visibleControls(wrapper)).toEqual([])
      expect(wrapper.text()).toContain('No further actions can be taken')
    })
  })

  describe('comment hint', () => {
    it('shows no "Optional for approval." hint when the approver can approve', async () => {
      const wrapper = await createWrapper(makeRequest({ availableActions: ['Approve', 'Cancel'] }))
      expect(wrapper.find('[data-testid="decision-comment-hint"]').exists()).toBe(false)
      expect(wrapper.text()).not.toContain('Optional for approval')
    })
  })

  describe('Approve', () => {
    it('posts the remarks and stays on the page, showing the response', async () => {
      submitAction.mockResolvedValue(makeRequest({ currentStageSequence: 3, availableActions: [] }))
      const wrapper = await createWrapper()
      getRequestById.mockClear()

      await wrapper.find('textarea').setValue('Looks fine')
      await click(wrapper, CONTROLS.approve)

      expect(submitAction).toHaveBeenCalledWith('102', {
        action: 'Approve',
        message: '<p>Looks fine</p>',
      })
      expect(getRequestById).not.toHaveBeenCalled()
      expect(mockPush).not.toHaveBeenCalled()
      expect(mockAddToast).toHaveBeenCalledWith(expect.objectContaining({ severity: 'success' }))
      expect(wrapper.text()).toContain('Stage 3 of 3')
      expect(visibleControls(wrapper)).toEqual([])
    })

    it('clears the comment when the response still allows a decision', async () => {
      submitAction.mockResolvedValue(makeRequest({ currentStageSequence: 3 }))
      const wrapper = await createWrapper()
      await wrapper.find('textarea').setValue('Looks fine')
      await click(wrapper, CONTROLS.approve)
      expect(wrapper.find('textarea').element.value).toBe('')
    })

    it('sends no message when the remarks are empty', async () => {
      submitAction.mockResolvedValue(makeRequest())
      const wrapper = await createWrapper()
      await wrapper.find('textarea').setValue('   ')
      await click(wrapper, CONTROLS.approve)
      expect(submitAction).toHaveBeenCalledWith('102', { action: 'Approve', message: undefined })
    })
  })

  describe('Cancel', () => {
    const pending = () => makeRequest({ cancellation: makeCancellation(), availableActions: [] })

    const startCancel = async (request = makeRequest()) => {
      const wrapper = await createWrapper(request)
      await choose(wrapper, 'Cancel Request')
      return wrapper
    }

    it('opens a dialog instead of sending straight away', async () => {
      const wrapper = await createWrapper()
      expect(wrapper.find(CANCEL_DIALOG.root).exists()).toBe(false)
      await choose(wrapper, 'Cancel Request')
      expect(wrapper.find(CANCEL_DIALOG.root).exists()).toBe(true)
      expect(wrapper.find('[data-testid="decision-validation-error"]').exists()).toBe(false)
      expect(submitAction).not.toHaveBeenCalled()
    })

    it('requires a reason in the dialog', async () => {
      const wrapper = await startCancel()
      await sendCancel(wrapper, '   ')
      expect(wrapper.get('[data-testid="cancel-reason-error"]').text()).toContain(
        'A cancellation reason is required',
      )
      expect(submitAction).not.toHaveBeenCalled()
    })

    it('sends nothing when dismissed, keeps the card comment and reopens empty', async () => {
      const wrapper = await createWrapper()
      await wrapper.get(CONTROLS.editor).setValue('Approval note')
      await choose(wrapper, 'Cancel Request')
      await wrapper.get(CANCEL_DIALOG.reason).setValue('Budget freeze')
      await click(wrapper, CANCEL_DIALOG.keep)

      expect(wrapper.find(CANCEL_DIALOG.root).exists()).toBe(false)
      expect(submitAction).not.toHaveBeenCalled()
      expect(wrapper.get<HTMLTextAreaElement>(CONTROLS.editor).element.value).toBe('Approval note')

      await choose(wrapper, 'Cancel Request')
      expect(wrapper.get<HTMLTextAreaElement>(CANCEL_DIALOG.reason).element.value).toBe('')
    })

    it('sends the dialog reason, not the approval comment', async () => {
      submitAction.mockResolvedValue(pending())
      const wrapper = await createWrapper()
      await wrapper.get(CONTROLS.editor).setValue('Approval note')
      await choose(wrapper, 'Cancel Request')
      await sendCancel(wrapper, 'Budget freeze')
      expect(submitAction).toHaveBeenCalledTimes(1)
      expect(submitAction).toHaveBeenCalledWith('102', {
        action: 'Cancel',
        message: '<p>Budget freeze</p>',
      })
    })

    it('reports a request sent to the requester, staying on the paused request', async () => {
      submitAction.mockResolvedValue(pending())
      const wrapper = await startCancel()
      await sendCancel(wrapper, 'Budget freeze')

      expect(mockAddToast).toHaveBeenCalledWith(
        expect.objectContaining({ detail: 'Cancellation request sent to the requester' }),
      )
      expect(mockPush).not.toHaveBeenCalled()
      expect(wrapper.find(CANCEL_DIALOG.root).exists()).toBe(false)
      expect(wrapper.find('[data-testid="flow-paused-badge"]').exists()).toBe(true)
      expect(visibleControls(wrapper)).toEqual([])
    })

    it('reports an immediate cancellation from an API without cancellation requests', async () => {
      submitAction.mockResolvedValue(makeRequest({ status: 'Cancelled', availableActions: [] }))
      const wrapper = await startCancel()
      await sendCancel(wrapper, 'Budget freeze')

      expect(mockAddToast).toHaveBeenCalledWith(
        expect.objectContaining({ detail: 'Request has been cancelled' }),
      )
      expect(mockPush).not.toHaveBeenCalled()
      expect(wrapper.text()).toContain('No further actions can be taken')
      expect(wrapper.find('[data-testid="flow-paused-badge"]').exists()).toBe(false)
    })

    it('shows the API message and reloads the details on HTTP 422', async () => {
      submitAction.mockRejectedValue(makeHttpError(422, 'Already paused.'))
      const wrapper = await startCancel()
      getRequestById.mockClear()
      getRequestById.mockResolvedValue(pending())
      await sendCancel(wrapper, 'Budget freeze')

      expect(mockAddToast).toHaveBeenCalledWith(
        expect.objectContaining({ severity: 'error', detail: 'Already paused.' }),
      )
      expect(getRequestById).toHaveBeenCalledWith('102')
      expect(visibleControls(wrapper)).toEqual([])
    })
  })

  describe('decision card layout', () => {
    it('lists the less common actions in the title menu, with no buttons for them', async () => {
      const wrapper = await createWrapper()
      const menu = wrapper.findComponent({ name: 'ActionMenu' })
      expect(menu.props('title')).toBe('More decision actions')
      expect(menuItems(wrapper).map((i) => i.label)).toEqual(['Raise Concern', 'Cancel Request'])
    })

    it('opens the menu from a named, focusable trigger', async () => {
      const wrapper = await createWrapper()
      const trigger = wrapper.get('[data-testid="decision-menu"] button')
      expect(trigger.attributes('aria-label')).toBe('More decision actions')
      expect(trigger.attributes('type')).toBe('button')
    })

    it('shows no menu trigger when there is nothing to list', async () => {
      const wrapper = await createWrapper(makeRequest({ availableActions: ['Approve'] }))
      expect(wrapper.find('[data-testid="decision-menu"]').exists()).toBe(false)
    })

    it('disables Raise Concern, with a hint, when there is no recipient', async () => {
      const wrapper = mount(ApprovalDecisionPanel, {
        global: { plugins: [PrimeVue] },
        props: {
          comment: '',
          commentError: null,
          isConcernMode: false,
          latestConcernHistory: null,
          concernAssigneeOptions: [],
          selectedConcernTarget: null,
          isSubmitting: false,
          availableActions: ['Approve', 'Cancel', 'RaiseConcern'],
        },
      })
      expect(menuItems(wrapper).map((i) => i.disabled)).toEqual([true, false])
      expect(wrapper.find('[data-testid="no-other-stages-hint"]').exists()).toBe(true)
    })

    it('disables the menu items while an action is being submitted', async () => {
      submitAction.mockReturnValue(new Promise(() => {}))
      const wrapper = await createWrapper()
      await click(wrapper, CONTROLS.approve)
      expect(menuItems(wrapper).map((i) => i.disabled)).toEqual([true, true])
    })

    it('offers no menu or Cancel Request on the Review Concern card', async () => {
      const wrapper = await createWrapper(concernForApprover)
      expect(wrapper.find(CONTROLS.recontinue).exists()).toBe(true)
      expect(menuItems(wrapper)).toEqual([])
      expect(wrapper.find('[data-testid="decision-menu"]').exists()).toBe(false)
    })
  })

  describe('Raise a Concern', () => {
    it('opens a dialog instead of sending straight away', async () => {
      const wrapper = await createWrapper()
      expect(wrapper.find(CONCERN_DIALOG.root).exists()).toBe(false)
      await choose(wrapper, 'Raise Concern')
      expect(wrapper.find(CONCERN_DIALOG.root).exists()).toBe(true)
      expect(submitAction).not.toHaveBeenCalled()
    })

    it('requires a reason in the dialog', async () => {
      const wrapper = await createWrapper()
      await raiseConcern(wrapper, '')
      expect(wrapper.get('[data-testid="concern-reason-error"]').text()).toContain(
        'A concern reason is required',
      )
      expect(submitAction).not.toHaveBeenCalled()
    })

    it('ignores the approval comment and sends the dialog reason', async () => {
      submitAction.mockResolvedValue(makeRequest({ status: 'ConcernRaised' }))
      const wrapper = await createWrapper()
      await wrapper.get(CONTROLS.editor).setValue('Approval note')
      await raiseConcern(wrapper, 'Budget code is missing')
      expect(submitAction).toHaveBeenCalledWith(
        '102',
        expect.objectContaining({ message: '<p>Budget code is missing</p>' }),
      )
    })

    it('defaults to the previous stage on Stage 2', async () => {
      submitAction.mockResolvedValue(makeRequest({ status: 'ConcernRaised' }))
      const wrapper = await createWrapper()
      await raiseConcern(wrapper, 'Budget code is missing')

      expect(submitAction).toHaveBeenCalledWith('102', {
        action: 'RaiseConcern',
        message: '<p>Budget code is missing</p>',
        targetStageOrder: 1,
      })
      expect(mockAddToast).toHaveBeenCalledWith(
        expect.objectContaining({ detail: expect.stringContaining('Committee President') }),
      )
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('closes the dialog and clears the comment once the concern is recorded', async () => {
      submitAction.mockResolvedValue(makeRequest())
      const wrapper = await createWrapper()
      await wrapper.get(CONTROLS.editor).setValue('Approval note')
      await raiseConcern(wrapper, 'Question')
      expect(wrapper.find(CONCERN_DIALOG.root).exists()).toBe(false)
      expect(wrapper.find('textarea').element.value).toBe('')
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('defaults to the requester on Stage 1', async () => {
      submitAction.mockResolvedValue(makeRequest({ status: 'ConcernRaised' }))
      const wrapper = await createWrapper(stage1Request)
      await raiseConcern(wrapper, 'Attach quotation')

      expect(submitAction).toHaveBeenCalledWith('101', {
        action: 'RaiseConcern',
        message: '<p>Attach quotation</p>',
        targetRequester: true,
      })
      expect(mockAddToast).toHaveBeenCalledWith(
        expect.objectContaining({ detail: expect.stringContaining('Requester: Alex Morgan') }),
      )
    })

    it('offers the requester and earlier approvers and sends the selected recipient', async () => {
      submitAction.mockResolvedValue(makeRequest({ status: 'ConcernRaised' }))
      const wrapper = await createWrapper()
      await raiseConcern(wrapper, 'Need finance input', (options) => {
        expect(options.map((o) => o.sequence)).toEqual([0, 1])
        return options.find((o) => o.sequence === 1)
      })

      expect(submitAction).toHaveBeenCalledWith(
        '102',
        expect.objectContaining({ action: 'RaiseConcern', targetStageOrder: 1 }),
      )
    })

    it('sends targetRequester when the requester is selected on a later stage', async () => {
      submitAction.mockResolvedValue(makeRequest({ status: 'ConcernRaised' }))
      const wrapper = await createWrapper()
      await raiseConcern(wrapper, 'Question', (options) => options.find((o) => o.isRequester))

      expect(submitAction).toHaveBeenCalledWith('102', {
        action: 'RaiseConcern',
        message: '<p>Question</p>',
        targetRequester: true,
      })
    })

    it('requires a recipient when one can be chosen', async () => {
      const wrapper = await createWrapper()
      await raiseConcern(wrapper, 'Question', () => null)
      expect(wrapper.get('[data-testid="concern-target-error"]').text()).toContain(
        'Select who should receive this',
      )
      expect(submitAction).not.toHaveBeenCalled()
    })

    it('keeps the dialog open when sending fails', async () => {
      submitAction.mockRejectedValue(makeHttpError(500))
      const wrapper = await createWrapper()
      await raiseConcern(wrapper, 'Question')
      expect(mockAddToast).toHaveBeenCalledWith(
        expect.objectContaining({ detail: expect.stringContaining('Failed to record concern') }),
      )
      expect(wrapper.find(CONCERN_DIALOG.root).exists()).toBe(true)
    })
  })

  describe('Re-continue Flow', () => {
    it('shows the concern as formatted text', async () => {
      const wrapper = await createWrapper(concernForApprover)
      const banner = wrapper.find('[data-testid="concern-notification-banner"]')
      expect(banner.text()).toContain('Budget code missing')
      expect(banner.text()).not.toContain('<p>')
      expect(banner.find('em').text()).toBe('missing')
    })

    it('requires remarks', async () => {
      const wrapper = await createWrapper(concernForApprover)
      await click(wrapper, CONTROLS.recontinue)
      expect(wrapper.find('[data-testid="decision-validation-error"]').text()).toContain(
        'Resolution comments are required',
      )
      expect(submitAction).not.toHaveBeenCalled()
    })

    it('posts ResolveConcern and stays on the page', async () => {
      submitAction.mockResolvedValue(makeRequest({ availableActions: [] }))
      const wrapper = await createWrapper(concernForApprover)
      await wrapper.find('textarea').setValue('Code added')
      await click(wrapper, CONTROLS.recontinue)
      expect(submitAction).toHaveBeenCalledWith('102', {
        action: 'ResolveConcern',
        message: '<p>Code added</p>',
      })
      expect(mockPush).not.toHaveBeenCalled()
    })
  })

  describe('Revoke Approval', () => {
    const openForm = async (wrapper: Awaited<ReturnType<typeof createWrapper>>) => {
      await choose(wrapper, 'Revoke Approval')
    }

    it('requires a reason', async () => {
      const wrapper = await createWrapper(approvedForFinalApprover)
      await openForm(wrapper)
      await click(wrapper, '[data-testid="confirm-revoke-btn"]')
      expect(wrapper.find('[data-testid="revoke-validation-error"]').text()).toContain(
        'A revocation reason is required',
      )
      expect(submitAction).not.toHaveBeenCalled()
    })

    it('posts RevokeApproval and updates the screen from the response', async () => {
      submitAction.mockResolvedValue(makeRequest({ availableActions: ['Approve', 'Cancel'] }))
      const wrapper = await createWrapper(approvedForFinalApprover)
      getRequestById.mockClear()
      await openForm(wrapper)
      await wrapper.find('textarea').setValue('Terms renegotiated')
      await click(wrapper, '[data-testid="confirm-revoke-btn"]')

      expect(submitAction).toHaveBeenCalledWith('102', {
        action: 'RevokeApproval',
        message: '<p>Terms renegotiated</p>',
      })
      expect(getRequestById).not.toHaveBeenCalled()
      expect(mockPush).not.toHaveBeenCalled()
      expect(wrapper.find(CONTROLS.panel).exists()).toBe(true)
    })

    it('closes the dialog on Cancel', async () => {
      const wrapper = await createWrapper(approvedForFinalApprover)
      await openForm(wrapper)
      await click(wrapper, '[data-testid="cancel-revoke-btn"]')
      expect(wrapper.find('[data-testid="revoke-approval-dialog"]').exists()).toBe(false)
    })
  })

  describe('rejected actions', () => {
    it.each([403, 422])(
      'shows the API message and reloads the details on HTTP %i',
      async (status) => {
        submitAction.mockRejectedValue(makeHttpError(status, 'This request has moved on.'))
        const wrapper = await createWrapper()
        getRequestById.mockClear()
        getRequestById.mockResolvedValue(makeRequest({ availableActions: [] }))

        await click(wrapper, CONTROLS.approve)

        expect(mockAddToast).toHaveBeenCalledWith(
          expect.objectContaining({ severity: 'error', detail: 'This request has moved on.' }),
        )
        expect(getRequestById).toHaveBeenCalledWith('102')
        expect(mockPush).not.toHaveBeenCalled()
        expect(visibleControls(wrapper)).toEqual([])
      },
    )

    it('does not reload on a server error, and keeps the typed message', async () => {
      submitAction.mockRejectedValue(makeHttpError(500))
      const wrapper = await createWrapper()
      getRequestById.mockClear()

      await choose(wrapper, 'Cancel Request')
      await sendCancel(wrapper, 'Stop')

      expect(mockAddToast).toHaveBeenCalledWith(
        expect.objectContaining({ detail: 'Failed to cancel request. Please try again.' }),
      )
      expect(getRequestById).not.toHaveBeenCalled()
      expect(wrapper.get<HTMLTextAreaElement>(CANCEL_DIALOG.reason).element.value).toBe('Stop')
      expect(mockPush).not.toHaveBeenCalled()
    })

    it.each([['resolve', CONTROLS.recontinue, concernForApprover, 'Failed to re-continue flow']])(
      'falls back to a generic message for %s',
      async (_name, selector, request, message) => {
        submitAction.mockRejectedValue(makeHttpError(500))
        const wrapper = await createWrapper(request)
        await wrapper.find('textarea').setValue('Text')
        await click(wrapper, selector)
        expect(mockAddToast).toHaveBeenCalledWith(
          expect.objectContaining({ detail: expect.stringContaining(message) }),
        )
      },
    )

    it('falls back to a generic message for approve and revoke', async () => {
      submitAction.mockRejectedValue(makeHttpError(500))
      const approveWrapper = await createWrapper()
      await click(approveWrapper, CONTROLS.approve)
      expect(mockAddToast).toHaveBeenLastCalledWith(
        expect.objectContaining({ detail: expect.stringContaining('Failed to approve') }),
      )

      const revokeWrapper = await createWrapper(approvedForFinalApprover)
      await choose(revokeWrapper, 'Revoke Approval')
      await revokeWrapper.find('textarea').setValue('Why')
      await click(revokeWrapper, '[data-testid="confirm-revoke-btn"]')
      expect(mockAddToast).toHaveBeenLastCalledWith(
        expect.objectContaining({ detail: expect.stringContaining('Failed to revoke') }),
      )
    })
  })

  it('shows the API message when the request cannot be loaded', async () => {
    getRequestById.mockRejectedValue(makeHttpError(403, 'You do not have access to this request.'))
    const wrapper = mount(ApprovalDetailView, { global: { plugins: [PrimeVue] } })
    await flushPromises()
    expect(wrapper.find('[data-testid="approval-detail-error"]').text()).toContain(
      'You do not have access to this request.',
    )
  })

  it('navigates back to approvals', async () => {
    const wrapper = await createWrapper()
    await click(wrapper, '[data-testid="page-layout-back"]')
    expect(mockPush).toHaveBeenCalledWith('/approvals')
  })

  it('shows the requester as the assignee when a concern is routed to them', async () => {
    const wrapper = await createWrapper({
      ...concernForApprover,
      availableActions: ['ResolveConcern'],
      concernRecipient: { userId: 101, name: 'Alex Morgan', email: 'user@e', isRequester: true },
      currentApproverName: 'Alex Morgan',
      currentApproverEmail: 'user@e',
      stages: [makeStage({ status: 'ConcernRaised' })],
    })
    expect(wrapper.text()).toContain('user@e')
  })

  describe('page header and history', () => {
    it('titles the page "Approval Details" with one h1 and the request title as a section heading', async () => {
      const wrapper = await createWrapper()
      expect(wrapper.findAll('h1')).toHaveLength(1)
      expect(wrapper.get('h1').text()).toBe('Approval Details')
      const requestTitle = wrapper.get('[data-testid="approval-detail-title"]')
      expect(requestTitle.element.tagName).toBe('H2')
    })

    it('shows an icon-only back button and subtitle on the title row', async () => {
      const wrapper = await createWrapper()
      expect(wrapper.find('[data-testid="app-breadcrumb"]').exists()).toBe(false)
      const header = wrapper.get('[data-testid="page-layout-header"]')
      expect(header.find('h1').exists()).toBe(true)
      const back = header.get('[data-testid="page-layout-back"]')
      expect(back.text()).toBe('')
      expect(back.attributes('aria-label')).toBe('Back to Approvals')
      expect(header.find('[data-testid="page-layout-subtitle"]').exists()).toBe(true)
    })

    it('shows the history inline in a History card, newest first, with formatted comments', async () => {
      const wrapper = await createWrapper(
        makeRequest({
          availableActions: [],
          history: [
            {
              id: 'h1',
              stageSequence: 1,
              stageTitle: 'Submission',
              actorName: 'Alex Morgan',
              actorEmail: 'user@shraddha.org',
              action: 'Submitted',
              comment: '<p>Initial <strong>request</strong></p>',
              timestamp: '2026-10-15T09:00:00Z',
              roles: [
                { id: 19, roleName: 'Normal User' },
                { id: 7, roleName: 'Super Admin' },
              ],
            },
            {
              id: 'h2',
              stageSequence: 1,
              stageTitle: 'Committee President',
              actorName: 'Committee President',
              actorEmail: 'president@shraddha.org',
              action: 'Approved',
              comment: null,
              timestamp: '2026-10-16T09:00:00Z',
              roles: [],
            },
          ],
        }),
      )
      const card = wrapper.get('[data-testid="request-history-card"]')
      expect(card.get('h3').text()).toBe('History')
      const headlines = card.findAll('[data-testid="history-headline"]').map((h) => h.text())
      expect(headlines).toEqual([
        'Approved at Stage 1 · Committee President',
        'Submitted the request for approval',
      ])
      expect(card.findAll('[data-testid="history-meta"]').map((m) => m.text())).toEqual([
        '• Super Admin',
      ])
      const comment = card.get('[data-testid="history-description"]')
      expect(comment.get('strong').text()).toBe('request')
      expect(comment.text()).not.toContain('<p>')
    })
  })

  it('offers no Edit or Delete, whatever the flags say', async () => {
    const wrapper = await createWrapper(makeRequest({ canEdit: true, canDelete: true }))
    expect(wrapper.find('[data-testid="edit-request-btn"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="delete-request-btn"]').exists()).toBe(false)
  })

  it('uses a plain textarea, not a rich text editor, for decision and revoke comments', async () => {
    for (const request of [makeRequest(), concernForApprover]) {
      const wrapper = await createWrapper(request)
      expect(wrapper.findAllComponents({ name: 'RichTextEditor' })).toHaveLength(0)
      expect(wrapper.get(CONTROLS.editor).element.tagName).toBe('TEXTAREA')
    }

    const revoke = await createWrapper(approvedForFinalApprover)
    await choose(revoke, 'Revoke Approval')
    expect(revoke.findAllComponents({ name: 'RichTextEditor' })).toHaveLength(0)
    expect(revoke.get('[data-testid="revoke-reason-editor"]').element.tagName).toBe('TEXTAREA')
  })

  it('stores the typed comment as escaped HTML paragraphs', async () => {
    submitAction.mockResolvedValue(makeRequest())
    const wrapper = await createWrapper()
    await wrapper.find('textarea').setValue('Line one\nline <two>\n\nNext')
    await click(wrapper, CONTROLS.approve)
    expect(submitAction).toHaveBeenCalledWith('102', {
      action: 'Approve',
      message: '<p>Line one<br>line &lt;two&gt;</p><p>Next</p>',
    })
  })

  describe('section cards', () => {
    const card = (wrapper: Awaited<ReturnType<typeof createWrapper>>, testId: string) =>
      wrapper
        .findAllComponents({ name: 'SectionCard' })
        .find((c) => c.attributes('data-testid') === testId)!

    it('uses the brand tone for the decision panel, and neutral in concern mode', async () => {
      const decide = await createWrapper()
      expect(card(decide, 'approval-decision-panel').props('tone')).toBe('brand')
      const concern = await createWrapper(concernForApprover)
      expect(card(concern, 'approval-decision-panel').props('tone')).toBe('neutral')
    })

    it('gives the titled cards a header row with a divider', async () => {
      const wrapper = await createWrapper()
      const titles = wrapper.findAll('[data-testid="section-card-header"] h3').map((h) => h.text())
      expect(titles).toEqual(['Request Context & Details', 'History', 'Approver Decision'])
    })

    it('puts content and history on the left and a sticky decision/progress panel on the right', async () => {
      const wrapper = await createWrapper()
      const layout = wrapper.get('[data-testid="approval-detail-layout"]')
      expect(layout.classes()).toContain('xl:grid-cols-10')

      const sidebar = wrapper.get('[data-testid="approval-detail-sidebar"]')
      expect(sidebar.classes()).toEqual(expect.arrayContaining(['xl:sticky', 'xl:col-span-3']))
      expect(sidebar.find('[data-testid="approval-decision-panel"]').exists()).toBe(true)
      expect(sidebar.find('[data-testid="approval-timeline"]').exists()).toBe(true)
      expect(sidebar.find('[data-testid="request-history-card"]').exists()).toBe(false)
      expect(sidebar.find('[data-testid="approval-request-description"]').exists()).toBe(false)
    })
  })
})
