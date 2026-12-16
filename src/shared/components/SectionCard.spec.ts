import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import SectionCard, { type SectionCardTone } from './SectionCard.vue'

describe('SectionCard.vue', () => {
  it('is a plain token-styled surface without a title', () => {
    const wrapper = mount(SectionCard, { slots: { default: '<p>Summary</p>' } })
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining([
        'rounded-shr-12',
        'border',
        'p-shr-lg',
        'shadow-shr-subtle',
        'border-neutral-border',
      ]),
    )
    expect(wrapper.find('[data-testid="section-card-header"]').exists()).toBe(false)
    expect(wrapper.text()).toBe('Summary')
  })

  it('shows the title as an h3 in a header row with a bottom divider', () => {
    const wrapper = mount(SectionCard, {
      props: { title: 'History', description: '3 events', icon: 'pi pi-history' },
      slots: { default: '<p>Body</p>' },
    })
    const header = wrapper.get('[data-testid="section-card-header"]')
    expect(header.classes()).toEqual(expect.arrayContaining(['border-b', 'border-neutral-divider']))
    expect(header.get('h3').text()).toBe('History')
    expect(header.get('h3 i').classes()).toContain('pi-history')
    expect(header.text()).toContain('3 events')
    expect(wrapper.findAll('h1, h2')).toHaveLength(0)
  })

  it('renders the actions and footer slots', () => {
    const wrapper = mount(SectionCard, {
      props: { title: 'Revoke Approval' },
      slots: { actions: '<button>Help</button>', footer: '<button>Confirm</button>' },
    })
    expect(wrapper.get('[data-testid="section-card-header"] button').text()).toBe('Help')
    const footer = wrapper.get('[data-testid="section-card-footer"]')
    expect(footer.classes()).toContain('border-t')
    expect(footer.text()).toBe('Confirm')
  })

  it('keeps the actions beside the title, letting a long description wrap instead', () => {
    const wrapper = mount(SectionCard, {
      props: { title: 'Approver Decision', description: 'A long description of the card.' },
      slots: { actions: '<button>Menu</button>' },
    })
    const heading = wrapper.get('[data-testid="section-card-header"] > div')
    expect(heading.classes()).toEqual(expect.arrayContaining(['flex-1', 'basis-40']))
  })

  it.each([
    ['neutral', 'border-neutral-border'],
    ['brand', 'border-brand-primary/40'],
    ['warning', 'border-semantic-warning/40'],
    ['error', 'border-semantic-error/40'],
  ])('the %s tone changes only the 1px border colour', (tone, border) => {
    const classes = mount(SectionCard, { props: { tone: tone as SectionCardTone } }).classes()
    expect(classes).toContain(border)
    expect(classes).toContain('border')
    expect(classes).not.toContain('border-2')
    expect(classes).toContain('bg-neutral-surface')
    expect(classes).toContain('shadow-shr-subtle')
  })
})
