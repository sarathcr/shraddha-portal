import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import AppBadge from './AppBadge.vue'

describe('AppBadge', () => {
  it('renders the value with the neutral tone by default', () => {
    const badge = mount(AppBadge, { props: { value: 'Inactive' } })
    expect(badge.text()).toBe('Inactive')
    expect(badge.attributes('data-tone')).toBe('neutral')
    expect(badge.classes()).toEqual(
      expect.arrayContaining(['rounded-shr-pill', 'bg-neutral-background']),
    )
  })

  it.each([
    ['success', 'bg-green-50'],
    ['brand', 'bg-brand-primary-light'],
    ['warning', 'bg-amber-50'],
    ['danger', 'bg-red-50'],
    ['inverse', 'bg-white/15'],
  ] as const)('applies the %s tone', (tone, bg) => {
    expect(mount(AppBadge, { props: { value: 'x', tone } }).classes()).toContain(bg)
  })

  it('uses compact padding for the small size', () => {
    expect(mount(AppBadge).classes()).toEqual(expect.arrayContaining(['px-2.5', 'py-1']))
    expect(mount(AppBadge, { props: { size: 'sm' } }).classes()).toEqual(
      expect.arrayContaining(['px-2', 'py-0.5']),
    )
  })

  it('prefers slot content and passes through extra classes', () => {
    const badge = mount(AppBadge, {
      props: { value: 'ignored' },
      slots: { default: 'Slotted' },
      attrs: { class: 'line-through' },
    })
    expect(badge.text()).toBe('Slotted')
    expect(badge.classes()).toContain('line-through')
  })
})
