import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import RichTextEditor from './RichTextEditor.vue'

vi.mock('primevue/editor', async () => {
  const { defineComponent } = await import('vue')
  return {
    default: defineComponent({
      name: 'PrimeVueEditor',
      inheritAttrs: false,
      props: {
        modelValue: String,
        readonly: Boolean,
        placeholder: String,
        invalid: Boolean,
        editorStyle: Object,
        modules: [Object, Array],
      },
      emits: ['update:modelValue', 'text-change', 'selection-change', 'load'],
      template: '<div class="editor-stub"><slot name="toolbar" /></div>',
    }),
  }
})

// Polyfill Range if running in JSDOM / headless environment
if (typeof window !== 'undefined') {
  if (!document.createRange) {
    document.createRange = () => {
      const range = new Range()
      return range
    }
  }
  if (!Range.prototype.getClientRects) {
    Range.prototype.getClientRects = () => [] as unknown as DOMRectList
  }
  if (!Range.prototype.getBoundingClientRect) {
    Range.prototype.getBoundingClientRect = () => ({
      bottom: 0,
      height: 0,
      left: 0,
      right: 0,
      top: 0,
      width: 0,
      x: 0,
      y: 0,
      toJSON: () => {},
    })
  }
}

describe('RichTextEditor.vue', { timeout: 15000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders default component structure with label and required marker', () => {
    const wrapper = mount(RichTextEditor, {
      props: {
        label: 'Article Description',
        required: true,
        placeholder: 'Enter content here...',
      },
      global: {
        plugins: [PrimeVue],
      },
    })

    expect(wrapper.find('.rich-text-editor-label').text()).toContain('Article Description')
    expect(wrapper.find('.rich-text-editor-label').text()).toContain('*')
    expect(wrapper.findComponent({ name: 'PrimeVueEditor' }).exists()).toBe(true)
  })

  it('handles two-way modelValue binding and emits update:modelValue on text update', async () => {
    const wrapper = mount(RichTextEditor, {
      props: {
        modelValue: '<p>Initial text</p>',
      },
      global: {
        plugins: [PrimeVue],
      },
    })

    const editorComponent = wrapper.findComponent({ name: 'PrimeVueEditor' })
    expect(editorComponent.exists()).toBe(true)
    expect(editorComponent.props('modelValue')).toBe('<p>Initial text</p>')

    await editorComponent.vm.$emit('update:modelValue', '<p>Updated content</p>')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')![0]).toEqual(['<p>Updated content</p>'])
  })

  it('forwards text-change and selection-change events from PrimeVue Editor', async () => {
    const wrapper = mount(RichTextEditor, {
      props: {
        modelValue: '',
      },
      global: {
        plugins: [PrimeVue],
      },
    })

    const editorComponent = wrapper.findComponent({ name: 'PrimeVueEditor' })
    const mockTextEvent = { htmlValue: '<p>Hi</p>', textValue: 'Hi\n', delta: {} }
    const mockSelectionEvent = { range: { index: 0, length: 2 }, oldRange: null, source: 'user' }

    await editorComponent.vm.$emit('text-change', mockTextEvent)
    expect(wrapper.emitted('text-change')).toBeTruthy()
    expect(wrapper.emitted('text-change')![0]).toEqual([mockTextEvent])

    await editorComponent.vm.$emit('selection-change', mockSelectionEvent)
    expect(wrapper.emitted('selection-change')).toBeTruthy()
    expect(wrapper.emitted('selection-change')![0]).toEqual([mockSelectionEvent])
  })

  it('emits focus and blur events on wrapper focusin/focusout', async () => {
    const wrapper = mount(RichTextEditor, {
      props: {},
      global: {
        plugins: [PrimeVue],
      },
    })

    await wrapper.trigger('focusin')
    expect(wrapper.emitted('focus')).toBeTruthy()

    await wrapper.trigger('focusout')
    expect(wrapper.emitted('blur')).toBeTruthy()
  })

  it('handles read-only state and applies is-readonly class', () => {
    const wrapper = mount(RichTextEditor, {
      props: {
        readonly: true,
        modelValue: '<p>Read only content</p>',
      },
      global: {
        plugins: [PrimeVue],
      },
    })

    expect(wrapper.classes()).toContain('is-readonly')
    const editorComponent = wrapper.findComponent({ name: 'PrimeVueEditor' })
    expect(editorComponent.props('readonly')).toBe(true)
  })

  it('handles disabled state and applies is-disabled class with readonly prop passed down', () => {
    const wrapper = mount(RichTextEditor, {
      props: {
        disabled: true,
      },
      global: {
        plugins: [PrimeVue],
      },
    })

    expect(wrapper.classes()).toContain('is-disabled')
    const editorComponent = wrapper.findComponent({ name: 'PrimeVueEditor' })
    expect(editorComponent.props('readonly')).toBe(true)
  })

  it('displays validation error styling and errorMessage when invalid is true', () => {
    const wrapper = mount(RichTextEditor, {
      props: {
        invalid: true,
        errorMessage: 'Content is strictly required.',
      },
      global: {
        plugins: [PrimeVue],
      },
    })

    expect(wrapper.classes()).toContain('is-invalid')
    const errorEl = wrapper.find('.rich-text-editor-error')
    expect(errorEl.exists()).toBe(true)
    expect(errorEl.text()).toBe('Content is strictly required.')
  })

  it('does not display error message when invalid is false', () => {
    const wrapper = mount(RichTextEditor, {
      props: {
        invalid: false,
        errorMessage: 'Content is strictly required.',
      },
      global: {
        plugins: [PrimeVue],
      },
    })

    expect(wrapper.classes()).not.toContain('is-invalid')
    expect(wrapper.find('.rich-text-editor-error').exists()).toBe(false)
  })

  it('configures custom toolbar preset minimal, standard, and full correctly', () => {
    const wrapperMinimal = mount(RichTextEditor, {
      props: { toolbar: 'minimal' },
      global: { plugins: [PrimeVue] },
    })
    expect(wrapperMinimal.find('.ql-bold').exists()).toBe(true)
    expect(wrapperMinimal.find('.ql-link').exists()).toBe(true)
    expect(wrapperMinimal.find('.ql-header').exists()).toBe(false)

    const wrapperStandard = mount(RichTextEditor, {
      props: { toolbar: 'standard' },
      global: { plugins: [PrimeVue] },
    })
    expect(wrapperStandard.find('.ql-header').exists()).toBe(true)
    expect(wrapperStandard.find('.ql-list[value="bullet"]').exists()).toBe(true)
    expect(wrapperStandard.find('.ql-font').exists()).toBe(false)

    const wrapperFull = mount(RichTextEditor, {
      props: { toolbar: 'full' },
      global: { plugins: [PrimeVue] },
    })
    expect(wrapperFull.find('.ql-header').exists()).toBe(true)
    // Font, colour, and background output is removed by sanitizing, so the full preset omits them
    expect(wrapperFull.find('.ql-font').exists()).toBe(false)
    expect(wrapperFull.find('.ql-color').exists()).toBe(false)
    expect(wrapperFull.find('.ql-background').exists()).toBe(false)
    expect(wrapperFull.find('.ql-align').exists()).toBe(true)
    expect(wrapperFull.find('.ql-indent').exists()).toBe(true)
    // Insert Image is opt-in through the image prop, in every preset
    expect(wrapperFull.find('.ql-image').exists()).toBe(false)
  })

  it('supports custom toolbar array prop', () => {
    const customToolbar = [['bold', 'italic'], ['clean']]
    const wrapper = mount(RichTextEditor, {
      props: { toolbar: customToolbar },
      global: { plugins: [PrimeVue] },
    })
    const modules = wrapper.findComponent({ name: 'PrimeVueEditor' }).props('modules')
    expect(modules.toolbar).toEqual(customToolbar)
    expect(wrapper.classes()).toContain('has-custom-array-toolbar')
  })

  it('supports custom toolbar template slot', () => {
    const wrapper = mount(RichTextEditor, {
      props: {},
      slots: {
        toolbar: '<span class="custom-toolbar-slot">Custom Controls</span>',
      },
      global: { plugins: [PrimeVue] },
    })

    expect(wrapper.find('.custom-toolbar-slot').exists()).toBe(true)
  })

  it('passes custom height and minHeight to editorStyle', () => {
    const wrapper = mount(RichTextEditor, {
      props: {
        height: '350px',
        minHeight: '220px',
      },
      global: {
        plugins: [PrimeVue],
      },
    })

    const editorComponent = wrapper.findComponent({ name: 'PrimeVueEditor' })
    expect(editorComponent.props('editorStyle')).toEqual({
      height: '350px',
      minHeight: '220px',
    })
  })

  it('renders RichTextEditorSkeleton and hides Editor when loading is true', () => {
    const wrapper = mount(RichTextEditor, {
      props: {
        loading: true,
        label: 'Description',
      },
      global: {
        plugins: [PrimeVue],
      },
    })

    expect(wrapper.findComponent({ name: 'RichTextEditorSkeleton' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'PrimeVueEditor' }).exists()).toBe(false)
  })
})
