import { describe, it, expect, vi, beforeAll } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import AppSelect from './AppSelect.vue'
import { primeVuePassThrough } from '@/shared/config/primeVuePassThrough'

const mountSelect = (props: Record<string, unknown> = {}) =>
  mount(AppSelect, {
    props: { options: [{ label: 'One', value: 1 }], optionLabel: 'label', ...props },
    global: { plugins: [[PrimeVue, { pt: primeVuePassThrough }]] },
  })

describe('AppSelect.vue', () => {
  // PrimeVue Select listens for orientation changes, which jsdom does not provide
  beforeAll(() => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    )
  })

  it('keeps the default form-field size when no size is set', () => {
    const root = mountSelect().find('.p-select')
    expect(root.classes().some((c) => c.startsWith('app-select--'))).toBe(false)
    expect(root.classes()).not.toContain('!h-9')
  })

  it.each([
    ['normal', ['!h-9', 'sm:!h-10'], 'text-role-label'],
    ['small', ['!h-8'], 'text-role-caption'],
  ])('applies the %s size to the root and label', (size, rootClasses, labelRole) => {
    const wrapper = mountSelect({ size })
    const root = wrapper.find('.p-select')
    expect(root.classes()).toEqual(expect.arrayContaining([`app-select--${size}`, ...rootClasses]))
    expect(wrapper.find('.p-select-label').classes()).toEqual(
      expect.arrayContaining(['font-poppins', labelRole, 'text-neutral-text']),
    )
  })

  it('keeps the global pass-through styles when a size is set', () => {
    const wrapper = mountSelect({ size: 'normal' })
    expect(wrapper.find('.p-select').classes()).toContain('!rounded-lg')
    expect(wrapper.find('.p-select-label').classes()).toContain('whitespace-break-spaces')
  })
})
