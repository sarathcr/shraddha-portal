import { describe, it, expect } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import FundGroupForm from './FundGroupForm.vue'

type FundGroupFormTestInstance = {
  name: string
  description: string
  selectedUsers: string[]
  coordinatorId: string
  onSubmit: () => Promise<void>
  onSelectedUsersChange: (nextValue: string[]) => void
}

describe('FundGroupForm', () => {
  const users = [
    { label: 'Aarav Mehta (aarav@shraddha.com)', value: 'u1' },
    { label: 'Nisha Sharma (nisha@shraddha.com)', value: 'u2' },
    { label: 'Rohit Patel (rohit@shraddha.com)', value: 'u3' },
  ]

  it('rejects invalid coordinator assignments before submit', async () => {
    const wrapper = mount(FundGroupForm, {
      props: {
        users,
        initialData: null,
      },
      global: {
        stubs: {
          AppFloatLabel: { template: '<div><slot /></div>' },
          AppInputText: { template: '<input />' },
          AppTextarea: { template: '<textarea />' },
          AppMultiSelect: { template: '<div />' },
          AppSelect: { template: '<div />' },
        },
      },
    })

    const form = wrapper.vm as unknown as FundGroupFormTestInstance
    form.name = 'Annual Fund'
    form.selectedUsers = ['u1']
    form.coordinatorId = 'u2'
    await nextTick()

    await form.onSubmit()

    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('submits a valid payload with the selected coordinator', async () => {
    const wrapper = mount(FundGroupForm, {
      props: {
        users,
        initialData: null,
      },
      global: {
        stubs: {
          AppFloatLabel: { template: '<div><slot /></div>' },
          AppInputText: { template: '<input />' },
          AppTextarea: { template: '<textarea />' },
          AppMultiSelect: { template: '<div />' },
          AppSelect: { template: '<div />' },
        },
      },
    })

    const form = wrapper.vm as unknown as FundGroupFormTestInstance
    form.name = 'Annual Fund'
    form.description = 'Main annual fund'
    form.selectedUsers = ['u1', 'u2']
    form.coordinatorId = 'u2'
    await nextTick()

    await form.onSubmit()

    expect(wrapper.emitted('submit')).toBeTruthy()
    expect(wrapper.emitted('submit')?.[0]?.[0]).toMatchObject({
      name: 'Annual Fund',
      description: 'Main annual fund',
      selectedUsers: ['u1', 'u2'],
      coordinatorId: 'u2',
    })
  })

  it('clears the coordinator when its user is removed, and keeps it otherwise', async () => {
    const wrapper = mount(FundGroupForm, {
      props: {
        users,
        initialData: {
          id: 'fg-1',
          name: 'Emergency Relief',
          description: 'Urgent support work',
          selectedUsers: ['u2', 'u3'],
          coordinatorId: 'u2',
        },
      },
      global: {
        stubs: {
          AppFloatLabel: { template: '<div><slot /></div>' },
          AppInputText: { template: '<input />' },
          AppTextarea: { template: '<textarea />' },
          AppMultiSelect: { template: '<div />' },
          AppSelect: { template: '<div />' },
        },
      },
    })
    const form = wrapper.vm as unknown as FundGroupFormTestInstance
    form.onSelectedUsersChange(['u1', 'u2', 'u3'])
    await nextTick()
    expect(form.coordinatorId).toBe('u2')
    form.onSelectedUsersChange(['u3'])
    await nextTick()
    expect(form.coordinatorId).toBe('')
    expect(form.selectedUsers).toEqual(['u3'])
  })

  it('says so when no user can be selected, unless read-only', () => {
    const stubs = {
      AppFloatLabel: { template: '<div><slot /></div>' },
      AppInputText: { template: '<input />' },
      AppTextarea: { template: '<textarea />' },
      AppMultiSelect: { template: '<div class="multi" />' },
      AppSelect: { template: '<div class="select" />' },
    }
    const empty = mount(FundGroupForm, { props: { users: [] }, global: { stubs } })
    expect(empty.find('[data-testid="no-selectable-users"]').text()).toBe(
      'All users already belong to a fund group.',
    )
    const readOnly = mount(FundGroupForm, {
      props: { users: [], readOnly: true },
      global: { stubs },
    })
    expect(readOnly.find('[data-testid="no-selectable-users"]').exists()).toBe(false)
    const filled = mount(FundGroupForm, { props: { users }, global: { stubs } })
    expect(filled.find('[data-testid="no-selectable-users"]').exists()).toBe(false)
  })

  it('puts Select Users and Coordinator in a two-column grid with required markers', () => {
    const wrapper = mount(FundGroupForm, {
      props: { users, initialData: null },
      global: {
        stubs: {
          AppFloatLabel: { template: '<div><slot /></div>' },
          AppInputText: { template: '<input />' },
          AppTextarea: { template: '<textarea />' },
          AppMultiSelect: { template: '<div class="multi" />' },
          AppSelect: {
            props: ['disabled', 'options'],
            template: '<div class="select" :data-disabled="disabled" />',
          },
        },
      },
    })
    const grid = wrapper.get('.md\\:grid-cols-2')
    expect(grid.find('.multi').exists()).toBe(true)
    expect(grid.find('.select').attributes('data-disabled')).toBe('true')
    const required = wrapper
      .findAll('label')
      .filter((label) => label.find('.text-semantic-error').exists())
      .map((label) => label.text().replace('*', '').trim())
    expect(required).toEqual(['Name', 'Select Users', 'Coordinator'])
  })

  const stubs = {
    AppFloatLabel: { template: '<div><slot /></div>' },
    AppInputText: { template: '<input />' },
    AppTextarea: { template: '<textarea />' },
    AppMultiSelect: { template: '<div />' },
    AppSelect: { template: '<div />' },
    ConfirmDialog: { template: '<div />' },
  }

  it('shows the spec messages for empty name, no users and a foreign coordinator', async () => {
    const wrapper = mount(FundGroupForm, { props: { users }, global: { stubs } })
    const form = wrapper.vm as unknown as FundGroupFormTestInstance
    await form.onSubmit()
    await flushPromises()
    expect(wrapper.text()).toContain('Name is required.')
    expect(wrapper.text()).toContain('Select at least one user.')
    expect(wrapper.text()).toContain('Coordinator is required.')
    form.name = 'Annual Fund'
    form.selectedUsers = ['u1']
    form.coordinatorId = 'u2'
    await form.onSubmit()
    await flushPromises()
    expect(wrapper.text()).toContain('Coordinator must be one of the selected users.')
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('shows API field errors under their fields', async () => {
    const wrapper = mount(FundGroupForm, { props: { users }, global: { stubs } })
    ;(
      wrapper.vm as unknown as { setFieldErrors: (e: Record<string, string>) => void }
    ).setFieldErrors({ name: 'A fund group with this name already exists.' })
    await flushPromises()
    expect(wrapper.text()).toContain('A fund group with this name already exists.')
  })
})
