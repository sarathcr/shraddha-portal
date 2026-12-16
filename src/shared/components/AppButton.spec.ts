import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import AppButton from './AppButton.vue'
import PrimeVue from 'primevue/config'

describe('AppButton.vue', () => {
  it('renders label and handles click', async () => {
    const handleClick = vi.fn()
    const wrapper = mount(AppButton, {
      props: {
        label: 'Submit Action',
        onClick: handleClick,
      },
      global: {
        plugins: [PrimeVue],
      },
    })

    expect(wrapper.text()).toContain('Submit Action')
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
  })

  it('renders secondary variant with correct styling', () => {
    const wrapper = mount(AppButton, {
      props: {
        label: 'Cancel',
        variant: 'secondary',
      },
      global: {
        plugins: [PrimeVue],
      },
    })

    expect(wrapper.classes()).toContain('!bg-neutral-surface')
  })

  it('renders danger variant', () => {
    const wrapper = mount(AppButton, {
      props: {
        label: 'Delete',
        variant: 'danger',
      },
      global: {
        plugins: [PrimeVue],
      },
    })

    expect(wrapper.classes()).toContain('!bg-semantic-error')
  })

  it('renders ghost variant and large size', () => {
    const wrapper = mount(AppButton, {
      props: {
        label: 'Ghost',
        variant: 'ghost',
        size: 'large',
      },
      global: {
        plugins: [PrimeVue],
      },
    })

    expect(wrapper.classes()).toContain('!bg-transparent')
    expect(wrapper.classes()).toContain('!h-11')
  })

  it('renders small size and respects disabled state', async () => {
    const wrapper = mount(AppButton, {
      props: {
        label: 'Small Disabled',
        size: 'small',
        disabled: true,
      },
      global: {
        plugins: [PrimeVue],
      },
    })

    expect(wrapper.classes()).toEqual(expect.arrayContaining(['!h-8', '!px-3', '!gap-1.5']))
    await wrapper.trigger('click')
    // Click should not emit or should be disabled
    expect(wrapper.find('button').attributes('disabled')).toBeDefined()
  })

  it.each([
    ['small', ['!h-8', '!w-8']],
    ['normal', ['!h-9', '!w-9']],
    ['large', ['!h-11', '!w-11']],
  ] as const)('makes icon-only %s buttons square', (size, expected) => {
    const wrapper = mount(AppButton, {
      props: { icon: 'pi pi-trash', size },
      global: { plugins: [PrimeVue] },
    })
    expect(wrapper.classes()).toEqual(expect.arrayContaining([...expected, '!px-0']))
  })

  it('keeps side padding when a label is present', () => {
    const wrapper = mount(AppButton, {
      props: { icon: 'pi pi-check', label: 'Save', size: 'small' },
      global: { plugins: [PrimeVue] },
    })
    expect(wrapper.classes()).toContain('!px-3')
    expect(wrapper.classes()).not.toContain('!w-8')
  })

  const mountVariant = (props: Record<string, unknown>) =>
    mount(AppButton, { props: { label: 'Act', ...props }, global: { plugins: [PrimeVue] } })

  it.each([
    ['success', '!bg-semantic-success'],
    ['warning', '!bg-semantic-warning'],
  ])('renders the filled %s variant with on-fill text', (variant, bgClass) => {
    const classes = mountVariant({ variant }).classes()
    expect(classes).toContain(bgClass)
    expect(classes).toContain('!text-neutral-on-fill')
  })

  it.each([
    ['danger', 'semantic-error'],
    ['success', 'semantic-success'],
    ['warning', 'semantic-warning'],
    ['primary', 'brand-primary'],
  ])('renders the outlined %s variant with tinted border and text', (variant, color) => {
    const classes = mountVariant({ variant, outlined: true }).classes()
    expect(classes).toContain('!bg-transparent')
    expect(classes).toContain(`!border-${color}/40`)
    expect(classes).toContain(`!text-${color}`)
    expect(classes).not.toContain('!text-neutral-on-fill')
  })

  it('ignores outlined on variants without an outline style', () => {
    const classes = mountVariant({ variant: 'secondary', outlined: true }).classes()
    expect(classes).toContain('!bg-neutral-surface')
  })
})
