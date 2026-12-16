import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import PrimeVue from 'primevue/config'
import AdvancedFilter from './AdvancedFilter.vue'
import AdvancedFilterField from './AdvancedFilterField.vue'
import type { FilterFieldConfig } from '@/shared/types/advancedFilter.types'

const OPTIONS = [
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
]

const fields: FilterFieldConfig[] = [
  { key: 'name', type: 'text', label: 'Name' },
  { key: 'status', type: 'select', label: 'Status', options: OPTIONS, defaultValue: 'active' },
  { key: 'roles', type: 'multiselect', label: 'Roles', options: OPTIONS },
]

// Renders the Drawer's slots inline and exposes its lifecycle events as buttons
const DrawerStub = {
  inheritAttrs: false,
  props: ['visible', 'header'],
  emits: ['update:visible', 'after-show', 'after-hide'],
  template: `
    <div v-if="visible" v-bind="$attrs" role="dialog" class="drawer-stub">
      <slot name="header" />
      <button class="drawer-close" @click="$emit('update:visible', false)" />
      <button class="drawer-after-show" @click="$emit('after-show')" />
      <button class="drawer-after-hide" @click="$emit('after-hide')" />
      <slot />
      <slot name="footer" />
    </div>`,
}

const mountFilter = (props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) =>
  mount(AdvancedFilter, {
    props: { visible: true, modelValue: {}, fields, ...props },
    attrs,
    attachTo: document.body,
    global: { plugins: [PrimeVue], stubs: { Drawer: DrawerStub } },
  })

type Wrapper = ReturnType<typeof mountFilter>

const fieldAt = (wrapper: Wrapper, index: number) =>
  wrapper.findAllComponents(AdvancedFilterField)[index]!
const footerButtons = (wrapper: Wrapper) =>
  wrapper.get('[data-testid="advanced-filter-footer"]').findAll('button')
const clickReset = (wrapper: Wrapper) => footerButtons(wrapper)[0]!.trigger('click')
const clickApply = (wrapper: Wrapper) => footerButtons(wrapper)[1]!.trigger('click')

beforeAll(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('AdvancedFilter', () => {
  describe('drawer shell', () => {
    it('opens with the default header, named dialog, fields and footer', () => {
      const wrapper = mountFilter()
      const dialog = wrapper.get('[role="dialog"]')
      const title = wrapper.get('.p-drawer-title')
      expect(title.text()).toBe('Filters')
      expect(dialog.attributes('aria-labelledby')).toBe(title.attributes('id'))
      expect(dialog.classes()).toEqual(expect.arrayContaining(['!w-[400px]', '!max-w-[90vw]']))
      expect(wrapper.get('[data-testid="advanced-filter-body"]').classes()).toContain('@container')
      expect(footerButtons(wrapper).map((b) => b.text())).toEqual(['Reset', 'Apply'])
    })

    it('uses the title and button label props', () => {
      const wrapper = mountFilter({ title: 'User filters', applyLabel: 'Go', resetLabel: 'Clear' })
      expect(wrapper.get('.p-drawer-title').text()).toBe('User filters')
      expect(footerButtons(wrapper).map((b) => b.text())).toEqual(['Clear', 'Go'])
    })

    it('lets the page replace the default width with its own class', () => {
      const dialog = mountFilter({}, { class: '!w-[720px]' }).get('[role="dialog"]')
      expect(dialog.classes()).toContain('!w-[720px]')
      expect(dialog.classes()).not.toContain('!w-[400px]')
      const other = mountFilter({}, { class: 'shadow-lg' }).get('[role="dialog"]')
      expect(other.classes()).toEqual(expect.arrayContaining(['shadow-lg', '!w-[400px]']))
    })

    it('renders nothing while hidden', () => {
      expect(mountFilter({ visible: false }).find('[role="dialog"]').exists()).toBe(false)
    })
  })

  describe('fields from configuration', () => {
    it('renders exactly the configured labelled controls, in order', () => {
      const wrapper = mountFilter()
      expect(wrapper.findAll('label').map((l) => l.text())).toEqual(['Name', 'Status', 'Roles'])
      expect(wrapper.findAll('[data-testid="advanced-filter-field"]')).toHaveLength(3)
    })

    it('shows the empty state and disables both actions without fields', () => {
      const wrapper = mountFilter({ fields: [] })
      expect(wrapper.get('[data-testid="advanced-filter-empty"]').text()).toContain(
        'No filters available',
      )
      footerButtons(wrapper).forEach((b) => expect(b.attributes('disabled')).toBeDefined())
    })

    it('shows one skeleton row per field and disables the actions while loading', () => {
      const wrapper = mountFilter({ loading: true })
      const skeleton = wrapper.get('[data-testid="advanced-filter-skeleton"]')
      expect(skeleton.attributes('aria-busy')).toBe('true')
      expect(skeleton.findAll('[data-testid="advanced-filter-skeleton-row"]')).toHaveLength(3)
      expect(wrapper.find('[data-testid="advanced-filter-skeleton-footer"]').exists()).toBe(false)
      expect(wrapper.find('[data-testid="advanced-filter-field"]').exists()).toBe(false)
      footerButtons(wrapper).forEach((b) => expect(b.attributes('disabled')).toBeDefined())
    })

    it('falls back to four skeleton rows when loading without fields', () => {
      const wrapper = mountFilter({ loading: true, fields: [] })
      expect(wrapper.findAll('[data-testid="advanced-filter-skeleton-row"]')).toHaveLength(4)
    })

    it('warns about a duplicate key and renders only the first field', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const wrapper = mountFilter({
        fields: [...fields, { key: 'status', type: 'text', label: 'Status again' }],
      })
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('"status"'))
      expect(wrapper.findAll('label').map((l) => l.text())).toEqual(['Name', 'Status', 'Roles'])
    })
  })

  describe('draft, Apply and Reset', () => {
    it('opens with the applied values and defaults for absent keys', async () => {
      const wrapper = mountFilter({ visible: false, modelValue: { roles: ['inactive'] } })
      await wrapper.setProps({ visible: true })
      expect(fieldAt(wrapper, 0).props('modelValue')).toBeNull()
      expect(fieldAt(wrapper, 1).props('modelValue')).toBe('active')
      expect(wrapper.get('#adv-filter-status').text()).toBe('Active')
      expect(fieldAt(wrapper, 2).props('modelValue')).toEqual(['inactive'])
    })

    it('Apply emits one normalised entry per key and closes', async () => {
      const wrapper = mountFilter()
      fieldAt(wrapper, 0).vm.$emit('update:modelValue', '  ')
      fieldAt(wrapper, 1).vm.$emit('update:modelValue', 'inactive')
      fieldAt(wrapper, 2).vm.$emit('update:modelValue', ['active'])
      await clickApply(wrapper)
      const expected = { name: null, status: 'inactive', roles: ['active'] }
      expect(wrapper.emitted('update:modelValue')).toEqual([[expected]])
      expect(wrapper.emitted('apply')).toEqual([[expected]])
      expect(wrapper.emitted('update:visible')).toEqual([[false]])
    })

    it('Apply stays enabled and re-emits an unchanged draft', async () => {
      const wrapper = mountFilter({ modelValue: { name: null, status: 'active', roles: null } })
      expect(footerButtons(wrapper)[1]!.attributes('disabled')).toBeUndefined()
      await clickApply(wrapper)
      expect(wrapper.emitted('apply')).toEqual([[{ name: null, status: 'active', roles: null }]])
    })

    it('Reset restores defaults, emits them and keeps the drawer open', async () => {
      const wrapper = mountFilter({ modelValue: { name: 'Asha', status: 'inactive' } })
      fieldAt(wrapper, 0).vm.$emit('update:modelValue', 'Meera')
      await clickReset(wrapper)
      const expected = { name: null, status: 'active', roles: null }
      expect(wrapper.emitted('update:modelValue')).toEqual([[expected]])
      expect(wrapper.emitted('reset')).toEqual([[expected]])
      expect(wrapper.emitted('update:visible')).toBeUndefined()
      expect(fieldAt(wrapper, 0).props('modelValue')).toBeNull()
      expect(fieldAt(wrapper, 1).props('modelValue')).toBe('active')
    })

    it('dismissing discards the draft', async () => {
      const wrapper = mountFilter({ modelValue: { status: 'active' } })
      fieldAt(wrapper, 1).vm.$emit('update:modelValue', 'inactive')
      await nextTick()
      expect(fieldAt(wrapper, 1).props('modelValue')).toBe('inactive')
      await wrapper.get('.drawer-close').trigger('click')
      expect(wrapper.emitted('update:visible')).toEqual([[false]])
      expect(wrapper.emitted('apply')).toBeUndefined()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      await wrapper.setProps({ visible: false })
      await wrapper.setProps({ visible: true })
      expect(fieldAt(wrapper, 1).props('modelValue')).toBe('active')
    })
  })

  describe('focus', () => {
    it('focuses the first field once shown and returns focus on hide', async () => {
      const trigger = document.createElement('button')
      document.body.appendChild(trigger)
      trigger.focus()
      const wrapper = mountFilter({ visible: false })
      await wrapper.setProps({ visible: true })
      await wrapper.get('.drawer-after-show').trigger('click')
      expect(document.activeElement?.id).toBe('adv-filter-name')
      await wrapper.get('.drawer-after-hide').trigger('click')
      await nextTick()
      expect(document.activeElement).toBe(trigger)
    })

    it('skips focusing when there are no fields or while loading', async () => {
      const empty = mountFilter({ fields: [] })
      await empty.get('.drawer-after-show').trigger('click')
      expect(document.activeElement).toBe(document.body)
      const loading = mountFilter({ loading: true })
      await loading.get('.drawer-after-show').trigger('click')
      expect(document.activeElement).toBe(document.body)
      // Nothing recorded to return to
      await loading.get('.drawer-after-hide').trigger('click')
      expect(document.activeElement).toBe(document.body)
    })
  })
})
