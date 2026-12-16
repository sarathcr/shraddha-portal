import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import GlobalLoader from '@/core/loader/GlobalLoader.vue'
import { useLoaderStore } from '@/core/loader/loaderStore'

describe('GlobalLoader', () => {
  beforeEach(() => setActivePinia(createPinia()))

  const mountGlobal = () => mount(GlobalLoader, { global: { stubs: { transition: false } } })

  it('mirrors the store: hidden by default, shown with the requested content', async () => {
    const wrapper = mountGlobal()
    expect(wrapper.find('[data-testid="app-loader"]').exists()).toBe(false)

    useLoaderStore().showGlobalLoader({ title: 'Signing you out', icon: 'pi pi-sign-out' })
    await wrapper.vm.$nextTick()

    expect(wrapper.get('[data-testid="app-loader-title"]').text()).toBe('Signing you out')
    expect(wrapper.find('i.pi-sign-out').exists()).toBe(true)

    useLoaderStore().hideGlobalLoader()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-testid="app-loader"]').exists()).toBe(false)
  })
})
