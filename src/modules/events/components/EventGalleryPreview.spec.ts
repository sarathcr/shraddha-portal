import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import EventGalleryPreview from './EventGalleryPreview.vue'
import type { EventGalleryImage } from '@/modules/events/types/event.types'

const IMAGES = ['one', 'two', 'three'].map(
  (name, i) =>
    ({ id: `img-${i}`, name, url: `https://cdn.example.org/${name}.jpg` }) as EventGalleryImage,
)

const mountPreview = (index: number | null = 0, images = IMAGES) =>
  mount(EventGalleryPreview, {
    props: {
      images,
      failedUrls: new Set<string>(),
      index,
      'onUpdate:index': (value: number | null) => wrapper.setProps({ index: value }),
    },
    global: {
      stubs: {
        AppDialog: {
          props: ['visible', 'header'],
          template: '<div v-if="visible" data-testid="dialog"><h2>{{ header }}</h2><slot /></div>',
        },
        AppButton: {
          props: ['label', 'disabled'],
          emits: ['click'],
          template: '<button :disabled="disabled" @click="$emit(\'click\')">{{ label }}</button>',
        },
      },
    },
    attachTo: document.body,
  })
// Assigned before any interaction, so the update handler above can reach it
let wrapper: ReturnType<typeof mountPreview>

const shown = () => wrapper.get('img').attributes('src')
const button = (which: 'previous' | 'next') =>
  wrapper.get(`[data-testid="gallery-preview-${which}"]`)
const counter = () => wrapper.get('[data-testid="gallery-preview-counter"]').text()

describe('EventGalleryPreview', () => {
  it('moves through the images with Next and Previous, showing the position', async () => {
    wrapper = mountPreview(0)
    expect(shown()).toContain('one.jpg')
    expect(counter()).toBe('1 of 3')
    expect(button('previous').attributes('disabled')).toBeDefined()

    await button('next').trigger('click')
    expect(shown()).toContain('two.jpg')
    expect(counter()).toBe('2 of 3')

    await button('next').trigger('click')
    expect(counter()).toBe('3 of 3')
    expect(button('next').attributes('disabled')).toBeDefined()

    await button('previous').trigger('click')
    expect(shown()).toContain('two.jpg')
    wrapper.unmount()
  })

  it('moves with the left and right arrow keys while open', async () => {
    wrapper = mountPreview(1)
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
    await wrapper.vm.$nextTick()
    expect(counter()).toBe('3 of 3')
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }))
    await wrapper.vm.$nextTick()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }))
    await wrapper.vm.$nextTick()
    expect(counter()).toBe('1 of 3')
    wrapper.unmount()
  })

  it('hides the controls for a single image and renders nothing when closed', () => {
    wrapper = mountPreview(0, IMAGES.slice(0, 1))
    expect(wrapper.find('[data-testid="gallery-preview-next"]').exists()).toBe(false)
    wrapper.unmount()
    wrapper = mountPreview(null)
    expect(wrapper.find('[data-testid="dialog"]').exists()).toBe(false)
    wrapper.unmount()
  })
})
