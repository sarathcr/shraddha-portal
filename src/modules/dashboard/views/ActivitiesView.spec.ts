import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import ActivitiesView from './ActivitiesView.vue'

const svc = vi.hoisted(() => ({ getActivities: vi.fn() }))
vi.mock('../services/dashboard.services', () => ({ dashboardService: svc }))

describe('ActivitiesView', () => {
  it('shows Coming Soon and makes no API call', () => {
    const wrapper = mount(ActivitiesView, { global: { plugins: [PrimeVue] } })
    expect(wrapper.text()).toContain('Coming Soon')
    expect(svc.getActivities).not.toHaveBeenCalled()
  })
})
