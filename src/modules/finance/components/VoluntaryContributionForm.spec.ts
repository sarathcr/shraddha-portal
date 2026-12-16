import { describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import VoluntaryContributionForm from './VoluntaryContributionForm.vue'

type FormVm = {
  name: string
  description: string
  onSubmit: () => Promise<void>
  setFieldErrors: (errors: Record<string, string>) => void
}

const mountForm = (initialData: { name: string; description: string } | null = null) =>
  mount(VoluntaryContributionForm, {
    props: { initialData },
    global: {
      stubs: {
        AppFloatLabel: { template: '<div><slot /></div>' },
        AppInputText: true,
        AppTextarea: true,
      },
    },
  })

describe('VoluntaryContributionForm', () => {
  it('validates name and description lengths before submitting', async () => {
    const wrapper = mountForm()
    const form = wrapper.vm as unknown as FormVm
    await form.onSubmit()
    await flushPromises()
    expect(wrapper.text()).toContain('Name is required.')
    form.name = 'x'.repeat(101)
    form.description = 'y'.repeat(501)
    await form.onSubmit()
    await flushPromises()
    expect(wrapper.text()).toContain('Name must be at most 100 characters.')
    expect(wrapper.text()).toContain('Description must be at most 500 characters.')
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('emits trimmed values and shows API field errors', async () => {
    const wrapper = mountForm()
    const form = wrapper.vm as unknown as FormVm
    form.name = '  Medical Aid '
    form.description = ' Support '
    await form.onSubmit()
    await flushPromises()
    expect(wrapper.emitted('submit')?.[0]).toEqual([
      { name: 'Medical Aid', description: 'Support' },
    ])
    form.setFieldErrors({ name: 'Duplicate name.' })
    await flushPromises()
    expect(wrapper.text()).toContain('Duplicate name.')
  })

  it('prefills the values when editing', async () => {
    const wrapper = mountForm({ name: 'Flood Relief', description: 'Help' })
    await (wrapper.vm as unknown as FormVm).onSubmit()
    await flushPromises()
    expect(wrapper.emitted('submit')?.[0]).toEqual([{ name: 'Flood Relief', description: 'Help' }])
  })
})
