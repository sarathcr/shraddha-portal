import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import PageLayout from './PageLayout.vue'

const mockPush = vi.fn()
let routerAvailable = true
vi.mock('vue-router', () => ({
  useRouter: () => (routerAvailable ? { push: mockPush } : undefined),
}))

const mountLayout = (props: Record<string, unknown>, extra: Record<string, unknown> = {}) =>
  mount(PageLayout, {
    props: { title: 'Request Details', ...props },
    global: { plugins: [PrimeVue], ...extra },
  })

describe('PageLayout.vue', () => {
  beforeEach(() => {
    mockPush.mockReset()
    routerAvailable = true
  })

  it('renders the title as the page h1 with no back control by default', () => {
    const wrapper = mountLayout({})
    expect(wrapper.findAll('h1')).toHaveLength(1)
    expect(wrapper.get('h1').text()).toBe('Request Details')
    expect(wrapper.find('[data-testid="page-layout-back"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="page-layout-actions"]').exists()).toBe(false)
  })

  it('shows a named back control on the title row that opens backTo', async () => {
    const wrapper = mountLayout({ backLabel: 'Back to Requests', backTo: '/requests' })
    const header = wrapper.get('[data-testid="page-layout-header"]')
    const back = header.get('[data-testid="page-layout-back"]')
    expect(back.element.tagName).toBe('BUTTON')
    expect(back.attributes('type')).toBe('button')
    // Icon only: the label is the accessible name and tooltip, never visible text
    expect(back.find('.pi-arrow-left').exists()).toBe(true)
    expect(back.text()).toBe('')
    expect(back.attributes('aria-label')).toBe('Back to Requests')
    expect(back.attributes('title')).toBe('Back to Requests')
    expect(header.find('[data-testid="page-layout-divider"]').exists()).toBe(true)

    await back.trigger('click')
    expect(mockPush).toHaveBeenCalledWith('/requests')
    expect(wrapper.emitted('back')).toHaveLength(1)
  })

  it('emits back without navigating when there is no backTo', async () => {
    const wrapper = mountLayout({ backLabel: 'Back' })
    await wrapper.get('[data-testid="page-layout-back"]').trigger('click')
    expect(wrapper.emitted('back')).toHaveLength(1)
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('still emits back outside a router, as in Storybook', async () => {
    routerAvailable = false
    const wrapper = mountLayout({ backLabel: 'Back', backTo: '/requests' })
    await wrapper.get('[data-testid="page-layout-back"]').trigger('click')
    expect(wrapper.emitted('back')).toHaveLength(1)
  })

  it('shows the subtitle under the title only when given', () => {
    expect(mountLayout({}).find('[data-testid="page-layout-subtitle"]').exists()).toBe(false)
    const wrapper = mountLayout({ subtitle: 'View request information.' })
    expect(wrapper.get('[data-testid="page-layout-subtitle"]').text()).toBe(
      'View request information.',
    )
  })

  it('renders the actions slot on the title row', () => {
    const wrapper = mount(PageLayout, {
      props: { title: 'Request Details' },
      slots: { actions: '<button>Edit</button>', default: '<p>Body</p>' },
      global: { plugins: [PrimeVue] },
    })
    expect(
      wrapper.get('[data-testid="page-layout-header"] [data-testid="page-layout-actions"]').text(),
    ).toBe('Edit')
    expect(wrapper.text()).toContain('Body')
  })
})
