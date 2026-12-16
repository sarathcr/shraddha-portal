import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import RichTextEditorSkeleton from './RichTextEditorSkeleton.vue'

describe('RichTextEditorSkeleton.vue', () => {
  it('renders default skeleton structure with label, toolbar, and content lines', () => {
    const wrapper = mount(RichTextEditorSkeleton, {
      global: {
        plugins: [PrimeVue],
      },
    })

    expect(wrapper.classes()).toContain('rich-text-editor-skeleton')
    expect(wrapper.attributes('aria-busy')).toBe('true')

    const skeletons = wrapper.findAllComponents({ name: 'Skeleton' })
    // Label + Toolbar (dropdown + 4 formatting + 3 list/link + 1 clean) + 5 content lines = 1 + 9 + 5 = 15
    expect(skeletons.length).toBeGreaterThanOrEqual(14)
  })

  it('hides label when hasLabel is false', () => {
    const wrapper = mount(RichTextEditorSkeleton, {
      props: {
        hasLabel: false,
      },
      global: {
        plugins: [PrimeVue],
      },
    })

    const skeletons = wrapper.findAllComponents({ name: 'Skeleton' })
    // No label skeleton
    expect(skeletons.length).toBeLessThan(15)
  })

  it('applies custom labelWidth and height', () => {
    const wrapper = mount(RichTextEditorSkeleton, {
      props: {
        labelWidth: '160px',
        height: '320px',
      },
      global: {
        plugins: [PrimeVue],
      },
    })

    const labelSkeleton = wrapper.findComponent({ name: 'Skeleton' })
    expect(labelSkeleton.props('width')).toBe('160px')

    const contentDiv = wrapper.find('.p-4')
    expect(contentDiv.attributes('style')).toContain('min-height: 320px')
  })

  it('hides toolbar when hasToolbar is false', () => {
    const wrapper = mount(RichTextEditorSkeleton, {
      props: {
        hasToolbar: false,
      },
      global: {
        plugins: [PrimeVue],
      },
    })

    expect(wrapper.find('.bg-neutral-background').exists()).toBe(false)
  })
})
