import { describe, it, expect, beforeAll } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import AppProgressBar from './AppProgressBar.vue'
import AppSkeleton from './AppSkeleton.vue'
import AppToast from './AppToast.vue'
import AppChart from './AppChart.vue'
import AppCard from './AppCard.vue'
import { useAppToast } from '../composables/useAppToast'

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: () => ({
      matches: false,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  })
})

describe('Shared Display Wrappers', () => {
  it('renders AppProgressBar with numbers and strings', () => {
    const wrapper = mount(AppProgressBar, {
      global: { plugins: [PrimeVue] },
      props: { value: '50' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders AppSkeleton and AppToast with useAppToast', () => {
    const skel = mount(AppSkeleton, {
      global: { plugins: [PrimeVue] },
      props: { width: '100px', height: '20px' },
    })
    expect(skel.exists()).toBe(true)

    const toast = mount(AppToast, { global: { plugins: [PrimeVue] } })
    expect(toast.exists()).toBe(true)
    expect(typeof useAppToast).toBe('function')
  })

  it('renders AppChart and AppCard', () => {
    const chart = mount(AppChart, {
      global: { plugins: [PrimeVue] },
      props: {
        type: 'bar',
        data: { labels: ['A'], datasets: [{ data: [1] }] },
      },
    })
    expect(chart.exists()).toBe(true)

    const card = mount(AppCard, {
      global: { plugins: [PrimeVue] },
      slots: {
        title: 'Title',
        content: 'Content',
      },
    })
    expect(card.exists()).toBe(true)
  })
})
