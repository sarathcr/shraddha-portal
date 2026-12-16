import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import Tooltip from 'primevue/tooltip'
import BadgeOverflowList from './BadgeOverflowList.vue'

const items = [
  { key: 'fg-1', label: 'Annual Fund', tone: 'warning' as const },
  { key: 'fg-2', label: 'Emergency Relief' },
  { key: 'fg-3', label: 'Sports Fund' },
]

const mountList = (list = items) =>
  mount(BadgeOverflowList, {
    props: {
      items: list,
      popoverId: 'pending-2026-02',
      noun: 'pending groups',
      listLabel: 'Pending groups',
    },
    global: {
      plugins: [PrimeVue],
      directives: { tooltip: Tooltip },
      stubs: {
        AppPopover: {
          props: ['id'],
          template: '<div class="popover" :id="id"><slot /></div>',
          methods: { toggle: () => undefined },
        },
      },
    },
  })

describe('BadgeOverflowList', () => {
  it('shows the first badge and a +N chip with an accessible name and a popover list', async () => {
    const wrapper = mountList()
    const badges = wrapper.findAll('[data-tone]')
    expect(badges[0]!.text()).toBe('Annual Fund')
    expect(badges[0]!.attributes('data-tone')).toBe('warning')
    const chip = wrapper.get('[data-testid="badge-overflow-more"]')
    expect(chip.text()).toBe('+2')
    expect(chip.attributes('aria-label')).toBe(
      'Show all 3 pending groups: Annual Fund, Emergency Relief, Sports Fund',
    )
    expect(chip.attributes('aria-controls')).toBe('pending-2026-02')
    await chip.trigger('click')
    const list = wrapper.get('.popover ul')
    expect(list.attributes('aria-label')).toBe('Pending groups')
    expect(list.findAll('li').map((li) => li.text())).toEqual([
      'Annual Fund',
      'Emergency Relief',
      'Sports Fund',
    ])
  })

  it('shows just the badge for one item, and nothing for none', () => {
    const one = mountList(items.slice(0, 1))
    expect(one.text()).toBe('Annual Fund')
    expect(one.find('[data-testid="badge-overflow-more"]').exists()).toBe(false)
    expect(mountList([]).html()).toBe('<!--v-if-->')
  })
})
