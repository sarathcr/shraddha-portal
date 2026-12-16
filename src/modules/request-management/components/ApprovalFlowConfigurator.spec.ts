import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import ApprovalFlowConfigurator from './ApprovalFlowConfigurator.vue'
import ApprovalFlowStageRow from './ApprovalFlowStageRow.vue'
import { requestService } from '@/modules/request-management/services/requestService'
import PrimeVue from 'primevue/config'

const presidentStage = {
  sequence: 1,
  title: 'Committee President',
  approverUserId: 12,
  approverName: 'Anita Rao',
  approverEmail: 'president@shraddha.org',
}

describe('ApprovalFlowConfigurator.vue', () => {
  const mockApprovers = [
    {
      userId: 12,
      name: 'Committee President',
      email: 'president@shraddha.org',
      department: 'President',
    },
    {
      userId: 13,
      name: 'HR Manager',
      email: 'hr@shraddha.org',
      department: 'Human Resources',
    },
    {
      userId: 14,
      name: 'Department Manager',
      email: 'manager@shraddha.org',
      department: 'Manager',
    },
    {
      userId: 15,
      name: 'Finance Controller',
      email: 'finance@shraddha.org',
      department: 'Finance',
    },
  ]

  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(requestService, 'searchApprovers').mockResolvedValue(mockApprovers)
  })

  function createWrapper(props = {}) {
    return mount(ApprovalFlowConfigurator, {
      props,
      global: {
        plugins: [PrimeVue],
        stubs: {
          AppButton: {
            template: '<button class="app-button"><slot>{{ label }}</slot></button>',
            props: ['label'],
          },
          Select: {
            template: '<div class="p-select-stub"><slot name="value" :value="modelValue" /></div>',
            props: ['modelValue', 'options'],
          },
          Tag: {
            template: '<span class="p-tag-stub">{{ value }}</span>',
            props: ['value'],
          },
        },
      },
    })
  }

  it('renders Stage 1 from the given President, pinned with no controls', () => {
    const wrapper = createWrapper({ modelValue: [presidentStage] })
    const stage1 = wrapper.find('[data-testid="stage-row-1"]')
    expect(stage1.text()).toContain('Anita Rao')
    expect(stage1.text()).toContain('president@shraddha.org')

    // Stage 1 has no drag handle, up/down arrows, or remove button
    expect(wrapper.find('[data-testid="drag-handle-1"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="move-up-1"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="move-down-1"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="remove-stage-1"]').exists()).toBe(false)

    // Stage 2 and 3 do not exist by default - remaining need to be added by user
    expect(wrapper.find('[data-testid="stage-row-2"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="stage-row-3"]').exists()).toBe(false)
  })

  it('has no hard-coded President before the API has answered', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('[data-testid="stage-row-1"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('president@shraddha.org')
  })

  it('shows the error explaining why the flow is unavailable', () => {
    const wrapper = createWrapper({
      modelValue: [],
      readOnly: true,
      flowError: 'An active Committee President is required',
    })
    const flowError = wrapper
      .findAllComponents({ name: 'AppAlert' })
      .find((c) => c.attributes('data-testid') === 'flow-load-error')!
    expect(flowError.text()).toContain('An active Committee President is required')
    expect(flowError.props('tone')).toBe('error')
    expect(wrapper.find('[data-testid="add-stage-btn"]').exists()).toBe(false)
  })

  it('adds a new sequential stage with no approver when clicking Add Stage', async () => {
    const wrapper = createWrapper({ modelValue: [presidentStage] })
    await wrapper.find('[data-testid="add-stage-btn"]').trigger('click')

    const latestStages = wrapper.emitted('update:modelValue')!.at(-1)![0] as Array<{
      sequence: number
      approverUserId: number | null
    }>
    expect(latestStages).toHaveLength(2)
    expect(latestStages[1]).toMatchObject({ sequence: 2, approverUserId: null })
  })

  it('names a stage after the selected approver department and keeps their user ID', async () => {
    const wrapper = createWrapper({ modelValue: [presidentStage] })
    const vm = wrapper.vm as unknown as {
      addStage: (user: (typeof mockApprovers)[number]) => void
    }
    vm.addStage(mockApprovers[1]!)
    await wrapper.vm.$nextTick()
    const latest = wrapper.emitted('update:modelValue')!.at(-1)![0] as Array<{
      title: string
      approverUserId: number
    }>
    expect(latest[1]).toMatchObject({ title: 'Human Resources', approverUserId: 13 })
  })

  it('rejects adding the President again through search', async () => {
    const wrapper = createWrapper({ modelValue: [presidentStage] })
    const vm = wrapper.vm as unknown as {
      addStage: (user: (typeof mockApprovers)[number]) => void
    }
    vm.addStage(mockApprovers[0]!)
    await wrapper.vm.$nextTick()
    const duplicate = wrapper
      .findAllComponents({ name: 'AppAlert' })
      .find((c) => c.attributes('data-testid') === 'duplicate-approver-error')!
    expect(duplicate.text()).toContain('This approver is already included in the approval flow')
    expect(duplicate.props('tone')).toBe('error')
    expect(wrapper.emitted('validationError')!.at(-1)).toEqual([
      'This approver is already included in the approval flow',
    ])
  })

  it('offers each stage only the approvers not assigned to another stage', async () => {
    const wrapper = createWrapper({
      modelValue: [
        presidentStage,
        { sequence: 2, title: 'HR', approverUserId: 13, approverName: '', approverEmail: '' },
        {
          sequence: 3,
          title: 'Stage 3',
          approverUserId: null,
          approverName: '',
          approverEmail: '',
        },
      ],
    })
    await new Promise((r) => setTimeout(r, 0))
    const optionIds = () =>
      wrapper
        .findAllComponents({ name: 'ApprovalFlowStageRow' })
        .map((row) =>
          (row.props('availableApprovers') as typeof mockApprovers).map((u) => u.userId),
        )

    // A row keeps its own approver, and loses those of earlier and later stages
    expect(optionIds()[1]).toEqual([13, 14, 15])
    expect(optionIds()[2]).toEqual([14, 15])

    // Removing a stage frees its approver again
    await wrapper.find('[data-testid="remove-stage-2"]').trigger('click')
    expect(optionIds()[1]).toEqual([13, 14, 15])
  })

  describe('server search', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('debounces typing into one search with the latest term', async () => {
      const wrapper = createWrapper({ modelValue: [presidentStage] })
      const spy = vi.mocked(requestService.searchApprovers)
      spy.mockClear()
      const vm = wrapper.vm as unknown as { onSearchApprovers: (q: string) => void }

      vm.onSearchApprovers('h')
      vm.onSearchApprovers('hr@')
      expect(spy).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(300)
      expect(spy).toHaveBeenCalledTimes(1)
      expect(spy).toHaveBeenCalledWith('hr@')
    })

    it('ignores an older search response that arrives late', async () => {
      let resolveOld!: (value: typeof mockApprovers) => void
      const wrapper = createWrapper({ modelValue: [presidentStage] })
      await vi.advanceTimersByTimeAsync(0)
      const spy = vi.mocked(requestService.searchApprovers)
      spy.mockReturnValueOnce(new Promise((resolve) => (resolveOld = resolve)))
      spy.mockResolvedValueOnce([mockApprovers[1]!])
      const vm = wrapper.vm as unknown as {
        onSearchApprovers: (q: string) => void
        availableApprovers: typeof mockApprovers
      }

      vm.onSearchApprovers('old')
      await vi.advanceTimersByTimeAsync(300)
      vm.onSearchApprovers('hr')
      await vi.advanceTimersByTimeAsync(300)
      resolveOld(mockApprovers)
      await vi.advanceTimersByTimeAsync(0)

      expect(vm.availableApprovers.map((u) => u.userId)).toEqual([13])
    })

    it('cancels a pending search on unmount', async () => {
      const wrapper = createWrapper({ modelValue: [presidentStage] })
      const spy = vi.mocked(requestService.searchApprovers)
      spy.mockClear()
      const vm = wrapper.vm as unknown as { onSearchApprovers: (q: string) => void }
      vm.onSearchApprovers('hr')
      wrapper.unmount()
      await vi.advanceTimersByTimeAsync(300)
      expect(spy).not.toHaveBeenCalled()
    })

    it('keeps the current options when a search fails', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      const wrapper = createWrapper({ modelValue: [presidentStage] })
      await vi.advanceTimersByTimeAsync(0)
      vi.mocked(requestService.searchApprovers).mockRejectedValueOnce(new Error('Down'))
      const vm = wrapper.vm as unknown as {
        onSearchApprovers: (q: string) => void
        availableApprovers: typeof mockApprovers
      }
      vm.onSearchApprovers('hr')
      await vi.advanceTimersByTimeAsync(300)
      expect(vm.availableApprovers).toHaveLength(mockApprovers.length)
    })
  })

  it('reorders stages via drag and drop without affecting Stage 1', async () => {
    const initialStages = [
      {
        sequence: 1,
        title: 'Committee President',
        approverUserId: 12,
        approverName: 'Committee President',
        approverEmail: 'president@shraddha.org',
      },
      {
        sequence: 2,
        title: 'HR Review',
        approverUserId: 13,
        approverName: 'HR Manager',
        approverEmail: 'hr@shraddha.org',
      },
      {
        sequence: 3,
        title: 'Department Manager',
        approverUserId: 14,
        approverName: 'Department Manager',
        approverEmail: 'manager@shraddha.org',
      },
    ]

    const wrapper = createWrapper({ modelValue: initialStages })

    // The whole row is the drag source: no separate handle, and no up/down arrows
    expect(wrapper.find('[data-testid^="drag-handle-"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="stage-row-2"]').attributes('draggable')).toBe('true')
    expect(wrapper.find('[data-testid="move-up-2"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="move-down-2"]').exists()).toBe(false)

    const vm = wrapper.vm as unknown as {
      reorderStages: (fromIndex: number, toIndex: number) => void
      onDragStart: (e: DragEvent, index: number) => void
      onDrop: (e: DragEvent, targetIndex: number) => void
      stages: Array<{ approverEmail: string }>
    }

    // Move Stage 3 (index 2) to Stage 2 (index 1)
    vm.reorderStages(2, 1)
    await wrapper.vm.$nextTick()

    const emitted = wrapper.emitted('update:modelValue')!.at(-1)![0] as Array<{
      sequence: number
      title: string
      approverEmail: string
    }>
    expect(emitted[0].approverEmail).toBe('president@shraddha.org')
    expect(emitted[1].approverEmail).toBe('manager@shraddha.org')
    expect(emitted[2].approverEmail).toBe('hr@shraddha.org')

    // Drag-drop event simulation
    const mockDataTransfer = {
      effectAllowed: '',
      dropEffect: '',
      setData: vi.fn(),
      getData: vi.fn(),
    }
    const mockDragStartEvent = {
      preventDefault: vi.fn(),
      dataTransfer: mockDataTransfer,
    } as unknown as DragEvent
    const mockDropEvent = {
      preventDefault: vi.fn(),
    } as unknown as DragEvent

    vm.onDragStart(mockDragStartEvent, 2)
    vm.onDrop(mockDropEvent, 1)
    await wrapper.vm.$nextTick()

    const latest = wrapper.emitted('update:modelValue')!.at(-1)![0] as Array<{
      approverEmail: string
    }>
    expect(latest[0].approverEmail).toBe('president@shraddha.org')
    expect(latest[1].approverEmail).toBe('hr@shraddha.org')
    expect(latest[2].approverEmail).toBe('manager@shraddha.org')
  })

  it('removes an additional stage and re-sequences', async () => {
    const initialStages = [
      {
        sequence: 1,
        title: 'Committee President',
        approverUserId: 12,
        approverName: 'Committee President',
        approverEmail: 'president@shraddha.org',
      },
      {
        sequence: 2,
        title: 'HR Review',
        approverUserId: 13,
        approverName: 'HR Manager',
        approverEmail: 'hr@shraddha.org',
      },
      {
        sequence: 3,
        title: 'Department Manager',
        approverUserId: 14,
        approverName: 'Department Manager',
        approverEmail: 'manager@shraddha.org',
      },
    ]

    const wrapper = createWrapper({ modelValue: initialStages })

    const removeStage2 = wrapper
      .findAllComponents({ name: 'ActionButton' })
      .find((c) => c.attributes('data-testid') === 'remove-stage-2')!
    expect(removeStage2.props()).toMatchObject({ icon: 'pi pi-trash', variant: 'danger' })
    expect(removeStage2.attributes('aria-label')).toBe('Remove Stage 2')
    await removeStage2.trigger('click')

    const emitted = wrapper.emitted('update:modelValue')!.at(-1)![0] as Array<{
      sequence: number
      approverEmail: string
    }>
    expect(emitted.length).toBe(2)
    expect(emitted[0].sequence).toBe(1)
    expect(emitted[0].approverEmail).toBe('president@shraddha.org')
    expect(emitted[1].sequence).toBe(2)
    expect(emitted[1].approverEmail).toBe('manager@shraddha.org')
  })

  it('rejects duplicate approver selection and displays error', async () => {
    const initialStages = [
      {
        sequence: 1,
        title: 'Committee President',
        approverUserId: 12,
        approverName: 'Committee President',
        approverEmail: 'president@shraddha.org',
      },
      {
        sequence: 2,
        title: 'HR Review',
        approverUserId: 13,
        approverName: 'HR Manager',
        approverEmail: 'hr@shraddha.org',
      },
    ]

    const wrapper = createWrapper({ modelValue: initialStages })

    // Call onSelectApprover directly on vm
    const vm = wrapper.vm as unknown as {
      onSelectApprover: (index: number, user: (typeof mockApprovers)[0] | null) => void
    }
    vm.onSelectApprover(1, mockApprovers[0]) // president@shraddha.org is already Stage 1
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[data-testid="duplicate-approver-error"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('This approver is already included in the approval flow')
    expect(wrapper.emitted('validationError')).toBeTruthy()
    expect(wrapper.emitted('validationError')!.at(-1)![0]).toBe(
      'This approver is already included in the approval flow',
    )
  })

  it('selects valid approver and updates stage', async () => {
    const initialStages = [
      {
        sequence: 1,
        title: 'Committee President',
        approverUserId: 12,
        approverName: 'Committee President',
        approverEmail: 'president@shraddha.org',
      },
      {
        sequence: 2,
        title: 'Stage 2',
        approverName: '',
        approverEmail: '',
      },
    ]

    const wrapper = createWrapper({ modelValue: initialStages })
    await wrapper.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 0))

    const vm = wrapper.vm as unknown as {
      onSelectApprover: (index: number, user: (typeof mockApprovers)[0] | null) => void
    }

    vm.onSelectApprover(1, mockApprovers[3]) // finance@shraddha.org
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[data-testid="duplicate-approver-error"]').exists()).toBe(false)
    const emitted = wrapper.emitted('update:modelValue')!.at(-1)![0] as Array<{
      approverEmail: string
    }>
    expect(emitted[1].approverEmail).toBe('finance@shraddha.org')

    // Null user selection does nothing
    vm.onSelectApprover(1, null)
  })

  it('respects Stage 1 boundary: cannot reorder or move Stage 1', async () => {
    const initialStages = [
      {
        sequence: 1,
        title: 'Committee President',
        approverUserId: 12,
        approverName: 'Committee President',
        approverEmail: 'president@shraddha.org',
      },
      {
        sequence: 2,
        title: 'HR Review',
        approverUserId: 13,
        approverName: 'HR Manager',
        approverEmail: 'hr@shraddha.org',
      },
    ]

    const wrapper = createWrapper({ modelValue: initialStages })
    const vm = wrapper.vm as unknown as {
      reorderStages: (fromIndex: number, toIndex: number) => void
      stages: Array<{ approverEmail: string }>
    }

    // Boundary conditions - Stage 1 (index 0) cannot be moved or targeted
    vm.reorderStages(0, 1)
    expect(vm.stages[0].approverEmail).toBe('president@shraddha.org')
    vm.reorderStages(1, 0)
    expect(vm.stages[0].approverEmail).toBe('president@shraddha.org')
    vm.reorderStages(1, 1)
    expect(vm.stages[1].approverEmail).toBe('hr@shraddha.org')
  })

  it('renders in readOnly mode with controls hidden', () => {
    const initialStages = [
      {
        sequence: 1,
        title: 'Committee President',
        approverUserId: 12,
        approverName: 'Committee President',
        approverEmail: 'president@shraddha.org',
      },
      {
        sequence: 2,
        title: 'HR Review',
        approverUserId: 13,
        approverName: 'HR Manager',
        approverEmail: 'hr@shraddha.org',
      },
    ]

    const wrapper = createWrapper({ modelValue: initialStages, readOnly: true })
    expect(wrapper.find('[data-testid="add-stage-btn"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="drag-handle-2"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="remove-stage-2"]').exists()).toBe(false)
  })

  describe('drag-and-drop cues', () => {
    const three = [
      {
        sequence: 1,
        title: 'Committee President',
        approverUserId: 12,
        approverName: 'President',
        approverEmail: 'p@shraddha.org',
      },
      {
        sequence: 2,
        title: 'HR',
        approverUserId: 13,
        approverName: 'HR',
        approverEmail: 'hr@shraddha.org',
      },
      {
        sequence: 3,
        title: 'Finance',
        approverUserId: 14,
        approverName: 'Finance',
        approverEmail: 'finance@shraddha.org',
      },
    ]
    const row = (w: ReturnType<typeof createWrapper>, seq: number) =>
      w.get(`[data-testid="stage-row-${seq}"]`)
    // Each row is 60px tall from its top; the pointer's half decides the drop edge
    const place = (w: ReturnType<typeof createWrapper>) =>
      [1, 2, 3].forEach((seq) => {
        const top = (seq - 1) * 70
        row(w, seq).element.getBoundingClientRect = () =>
          ({
            top,
            height: 60,
            bottom: top + 60,
            left: 0,
            right: 0,
            width: 0,
            x: 0,
            y: top,
          }) as DOMRect
      })
    const order = (w: ReturnType<typeof createWrapper>) =>
      (
        w.emitted('update:modelValue')!.at(-1)![0] as Array<{
          approverEmail: string
          sequence: number
        }>
      ).map((st) => `${st.sequence}:${st.approverEmail.split('@')[0]}`)

    it('shows the hint, a lock on Stage 1, and a hover grip only on draggable stages', () => {
      const w = createWrapper({ modelValue: three })
      expect(w.get('[data-testid="reorder-hint"]').text()).toBe('Drag a stage to change its order')
      expect(w.find('[data-testid="stage-marker-1"] [data-testid="stage-lock"]').exists()).toBe(
        true,
      )
      expect(w.find('[data-testid="stage-marker-1"] [data-testid="stage-grip"]').exists()).toBe(
        false,
      )
      expect(
        w.get('[data-testid="stage-marker-2"] [data-testid="stage-grip"]').classes(),
      ).toContain('group-hover:inline')
      expect(row(w, 2).classes()).toEqual(
        expect.arrayContaining(['cursor-grab', 'hover:shadow-shr-raised']),
      )
      expect(row(w, 1).attributes('draggable')).toBe('false')
    })

    it('hides the hint and cues while read-only', () => {
      const w = createWrapper({ modelValue: three, readOnly: true })
      expect(w.find('[data-testid="reorder-hint"]').exists()).toBe(false)
      expect(w.find('[data-testid="stage-grip"]').exists()).toBe(false)
      expect(row(w, 2).attributes('draggable')).toBe('false')
    })

    it('draws the drop line above a row from the upper half and lands the stage there', async () => {
      const w = createWrapper({ modelValue: three })
      place(w)
      await row(w, 3).trigger('dragstart')
      expect(row(w, 3).classes()).toContain('border-dashed')

      await row(w, 2).trigger('dragover', { clientY: 75 })
      expect(w.get('[data-testid="drop-line-2"]').attributes('data-edge')).toBe('before')

      await row(w, 2).trigger('drop', { clientY: 75 })
      expect(order(w)).toEqual(['1:p', '2:finance', '3:hr'])
      expect(w.find('[data-testid^="drop-line-"]').exists()).toBe(false)
    })

    it('draws the drop line below a row from the lower half and lands the stage after it', async () => {
      const w = createWrapper({ modelValue: three })
      place(w)
      await row(w, 2).trigger('dragstart')
      await row(w, 3).trigger('dragover', { clientY: 185 })
      expect(w.get('[data-testid="drop-line-3"]').attributes('data-edge')).toBe('after')

      await row(w, 3).trigger('drop', { clientY: 185 })
      expect(order(w)).toEqual(['1:p', '2:finance', '3:hr'])
    })

    it('blocks dragging Stage 1, dropping on it, and any drop line above it', async () => {
      const w = createWrapper({ modelValue: three })
      place(w)
      const start = new Event('dragstart', { cancelable: true })
      row(w, 1).element.dispatchEvent(start)
      expect(start.defaultPrevented).toBe(true)

      await row(w, 3).trigger('dragstart')
      const over = new Event('dragover', { cancelable: true })
      row(w, 1).element.dispatchEvent(over)
      await w.vm.$nextTick()
      expect(over.defaultPrevented).toBe(false)
      expect(w.find('[data-testid="drop-line-1"]').exists()).toBe(false)

      await row(w, 1).trigger('drop')
      expect(w.emitted('update:modelValue')?.length ?? 0).toBe(0)
    })
  })

  it('does not offer the requester as an approver', async () => {
    const wrapper = createWrapper({
      modelValue: [
        presidentStage,
        {
          sequence: 2,
          title: 'Stage 2',
          approverUserId: null,
          approverName: '',
          approverEmail: '',
        },
      ],
      requesterEmail: 'HR@shraddha.org',
    })
    await flushPromises()
    const options = wrapper.findAllComponents(ApprovalFlowStageRow)[1].props('availableApprovers')
    expect(options.map((u) => u.userId)).toEqual([14, 15])
  })
})
