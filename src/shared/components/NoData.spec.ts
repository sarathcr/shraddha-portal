import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import NoData from './NoData.vue'

const part = (wrapper: ReturnType<typeof mount>, id: string) =>
  wrapper.find(`[data-testid="no-data-${id}"]`)

describe('NoData', () => {
  it('renders the empty defaults as a status region', () => {
    const wrapper = mount(NoData)
    expect(wrapper.attributes('role')).toBe('status')
    expect(wrapper.attributes('data-variant')).toBe('empty')
    expect(part(wrapper, 'title').text()).toBe('No records found')
    // Empty states show a title only, never a description line
    expect(part(wrapper, 'description').exists()).toBe(false)
    expect(wrapper.find('.pi-inbox').exists()).toBe(true)
  })

  it('uses search wording and icon for the no-results variant', () => {
    const wrapper = mount(NoData, { props: { variant: 'no-results' } })
    expect(part(wrapper, 'title').text()).toBe('No results found')
    expect(part(wrapper, 'description').exists()).toBe(false)
    expect(wrapper.find('.pi-search').exists()).toBe(true)
  })

  it('lets props override the default title and icon', () => {
    const wrapper = mount(NoData, {
      props: { title: 'No roles found', icon: 'pi pi-shield' },
    })
    expect(part(wrapper, 'title').text()).toBe('No roles found')
    expect(wrapper.find('.pi-shield').exists()).toBe(true)
    expect(wrapper.find('.pi-inbox').exists()).toBe(false)
  })

  it('switches layout for the small size and the bordered style', () => {
    const md = mount(NoData)
    expect(md.classes()).toEqual(expect.arrayContaining(['flex-col', 'text-center']))
    expect(md.classes()).not.toContain('border-dashed')

    const sm = mount(NoData, { props: { size: 'sm', bordered: true } })
    expect(sm.classes()).not.toContain('flex-col')
    expect(sm.classes()).toEqual(expect.arrayContaining(['text-left', 'border-dashed']))
  })

  it('renders title and action slots', () => {
    const wrapper = mount(NoData, {
      slots: {
        title: 'Custom title',
        action: '<button>Add</button>',
      },
    })
    expect(part(wrapper, 'title').text()).toBe('Custom title')
    expect(wrapper.find('button').text()).toBe('Add')
  })

  it('omits the action area when no action slot is given', () => {
    expect(mount(NoData).find('button').exists()).toBe(false)
  })
})
