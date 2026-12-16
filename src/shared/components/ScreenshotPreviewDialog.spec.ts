import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import ScreenshotPreviewDialog from './ScreenshotPreviewDialog.vue'

const AppDialogStub = defineComponent({
  name: 'AppDialog',
  props: ['visible', 'header'],
  emits: ['update:visible'],
  setup:
    (props, { slots }) =>
    () =>
      props.visible
        ? h('div', { class: 'dialog', 'data-header': props.header }, [
            slots.default?.(),
            slots.footer?.(),
          ])
        : null,
})

const mountPreview = (props: Record<string, unknown>) =>
  mount(ScreenshotPreviewDialog, {
    props: { visible: true, url: 'https://example.org/r.png', name: 'r.png', ...props },
    global: {
      stubs: {
        AppDialog: AppDialogStub,
        AppButton: {
          props: ['label'],
          emits: ['click'],
          template: '<button @click="$emit(\'click\')">{{ label }}</button>',
        },
      },
    },
  })

describe('ScreenshotPreviewDialog', () => {
  it('shows an image scaled to fit, titled with the file name', () => {
    const wrapper = mountPreview({})
    expect(wrapper.get('.dialog').attributes('data-header')).toBe('r.png')
    const img = wrapper.get('[data-testid="screenshot-image"]')
    expect(img.attributes()).toMatchObject({ src: 'https://example.org/r.png', alt: 'r.png' })
    expect(img.classes()).toEqual(expect.arrayContaining(['max-h-[70vh]', 'object-contain']))
    expect(wrapper.find('[data-testid="screenshot-pdf"]').exists()).toBe(false)
  })

  it('embeds a PDF, by file name or data URL', () => {
    const byName = mountPreview({ url: 'https://example.org/s.pdf', name: 'Statement.PDF' })
    expect(byName.get('[data-testid="screenshot-pdf"]').attributes('src')).toBe(
      'https://example.org/s.pdf',
    )
    const byUrl = mountPreview({ url: 'data:application/pdf;base64,JVBE', name: 'statement' })
    expect(byUrl.find('[data-testid="screenshot-pdf"]').exists()).toBe(true)
    expect(byUrl.find('[data-testid="screenshot-image"]').exists()).toBe(false)
  })

  it('falls back to "Preview not available" when the image fails, keeping Open in new tab', async () => {
    const wrapper = mountPreview({})
    await wrapper.get('[data-testid="screenshot-image"]').trigger('error')
    expect(wrapper.get('[data-testid="screenshot-unavailable"]').text()).toBe(
      'Preview not available',
    )
    expect(wrapper.find('[data-testid="screenshot-image"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="screenshot-open-tab"]').exists()).toBe(true)
    // Reopening tries again
    await wrapper.setProps({ visible: false })
    await wrapper.setProps({ visible: true })
    expect(wrapper.find('[data-testid="screenshot-image"]').exists()).toBe(true)
  })

  it('opens the file in a new tab from the footer, and Close closes the popup', async () => {
    const wrapper = mountPreview({})
    expect(wrapper.get('[data-testid="screenshot-open-tab"]').attributes()).toMatchObject({
      href: 'https://example.org/r.png',
      target: '_blank',
      rel: 'noopener',
    })
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Close')!
      .trigger('click')
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
  })

  it('shows "Preview not available" without a file', () => {
    const wrapper = mountPreview({ url: null })
    expect(wrapper.find('[data-testid="screenshot-unavailable"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="screenshot-open-tab"]').exists()).toBe(false)
  })
})
