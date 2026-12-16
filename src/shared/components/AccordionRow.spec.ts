import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import AccordionRow from './AccordionRow.vue'

const mountRow = (props: Record<string, unknown> = {}) =>
  mount(AccordionRow, {
    props: {
      expanded: false,
      panelId: 'row-panel',
      toggleLabel: 'Show details',
      panelLabel: 'Row details',
      isActive: true,
      ...props,
    },
    slots: {
      title: '<span>Row title</span>',
      actions: '<button class="row-action">Action</button>',
      default: '<button class="panel-content">Details</button>',
    },
  })

describe('AccordionRow', () => {
  it('shows the title and actions but hides the panel when collapsed', () => {
    const wrapper = mountRow()
    const header = wrapper.get('[aria-expanded]')
    expect(header.attributes('aria-expanded')).toBe('false')
    expect(header.attributes('aria-label')).toBe('Show details')
    expect(header.text()).toContain('Row title')
    expect(wrapper.find('.row-action').exists()).toBe(true)
    expect(wrapper.find('.panel-content').exists()).toBe(false)
  })

  it('shows the labelled panel when expanded', () => {
    const wrapper = mountRow({ expanded: true, panelClass: 'sm:ml-6' })
    const panel = wrapper.get('#row-panel')
    expect(wrapper.get('[aria-expanded]').attributes('aria-controls')).toBe('row-panel')
    expect(panel.attributes('aria-label')).toBe('Row details')
    expect(panel.classes()).toContain('sm:ml-6')
    expect(panel.find('.panel-content').exists()).toBe(true)
  })

  it('shows the active and inactive status', () => {
    expect(mountRow().text()).toContain('Active')
    expect(mountRow({ isActive: false }).text()).toContain('Inactive')
  })

  it('toggles once from the header button and from the row', async () => {
    const wrapper = mountRow()
    await wrapper.get('[aria-expanded]').trigger('click')
    expect(wrapper.emitted('toggle')).toHaveLength(1)
    await wrapper.trigger('click')
    expect(wrapper.emitted('toggle')).toHaveLength(2)
  })

  it('does not toggle when clicking the actions or the expanded panel', async () => {
    const wrapper = mountRow({ expanded: true })
    await wrapper.get('.row-action').trigger('click')
    await wrapper.get('.panel-content').trigger('click')
    expect(wrapper.emitted('toggle')).toBeUndefined()
  })

  it('replaces the Active badge with a configured status', () => {
    const wrapper = mountRow({ status: { label: 'In progress', tone: 'warning' } })
    const badge = wrapper.get('[data-testid="app-badge"]')
    expect(badge.text()).toBe('In progress')
    expect(badge.attributes('data-tone')).toBe('warning')
  })

  it('keeps the Active and Inactive badge without a status', () => {
    expect(mountRow().get('[data-testid="app-badge"]').text()).toBe('Active')
    const inactive = mountRow({ isActive: false }).get('[data-testid="app-badge"]')
    expect([inactive.text(), inactive.attributes('data-tone')]).toEqual(['Inactive', 'neutral'])
  })

  it('renders a custom header in place of the chevron, title and badge', () => {
    const wrapper = mount(AccordionRow, {
      props: { expanded: true, panelId: 'p', toggleLabel: 'Toggle', panelLabel: 'Panel' },
      slots: {
        header: `<template #header="{ expanded }"><span class="custom">Open: {{ expanded }}</span></template>`,
        default: '<p>Body</p>',
      },
    })
    const toggle = wrapper.get('[aria-expanded]')
    expect(toggle.get('.custom').text()).toBe('Open: true')
    expect(toggle.find('.pi-chevron-down').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Inactive')
  })

  it('keeps the panel mounted but hidden while collapsed with keepMounted', async () => {
    const wrapper = mountRow({ keepMounted: true })
    expect(wrapper.get('#row-panel').attributes('style')).toContain('display: none')
    await wrapper.setProps({ expanded: true })
    expect(wrapper.get('#row-panel').attributes('style') ?? '').not.toContain('display: none')
  })
})
