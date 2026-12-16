import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount, flushPromises, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import RichTextEditor from './RichTextEditor.vue'
import RichTextContent from './RichTextContent.vue'
import { EDITOR_IMAGE_ERROR } from '@/shared/utils/editorImage'

/**
 * Round trips through the real Quill editor: format with the toolbar as a user would, then check
 * the saved HTML and how `RichTextContent` displays it after sanitizing.
 */

// jsdom has no layout, which Quill's selection and tooltip code ask for
const rect = { bottom: 0, height: 0, left: 0, right: 0, top: 0, width: 0, x: 0, y: 0 }
Range.prototype.getBoundingClientRect = () => ({ ...rect, toJSON: () => rect })
Range.prototype.getClientRects = () => [] as unknown as DOMRectList

interface Quill {
  setText: (text: string, source?: string) => void
  setSelection: (index: number, length: number, source?: string) => void
  formatLine: (index: number, length: number, name: string, value: unknown, source?: string) => void
  getSemanticHTML: () => string
  theme: { tooltip: { boundsContainer: HTMLElement; root: HTMLElement } }
}

let wrapper: VueWrapper | null = null

/** Clears the selection and lets Quill's selectionchange events settle before the editor goes. */
async function teardown(w: VueWrapper | null): Promise<void> {
  const editor = w?.findComponent({ name: 'Editor' })
  const quill = (
    editor?.vm as unknown as {
      quill?: {
        blur?: () => void
        disable?: () => void
        off?: (event: string) => void
        setSelection?: (index: number | null, length?: number, source?: string) => void
      }
    }
  )?.quill

  quill?.setSelection?.(null, 0, 'silent')
  quill?.blur?.()
  quill?.disable?.()
  quill?.off?.('selection-change')
  quill?.off?.('text-change')
  quill?.off?.('editor-change')
  window.getSelection()?.removeAllRanges()
  await new Promise((resolve) => setTimeout(resolve, 20))
  w?.unmount()
  await new Promise((resolve) => setTimeout(resolve, 20))
}

afterEach(async () => {
  await teardown(wrapper)
  wrapper = null
})

async function mountEditor(props: Record<string, unknown> = {}) {
  wrapper = mount(RichTextEditor, {
    props: { modelValue: '', ...props },
    global: { plugins: [PrimeVue] },
    attachTo: document.body,
  })
  const editorQuill = (): Quill | undefined => {
    const editor = wrapper?.findComponent({ name: 'Editor' })
    return (editor?.vm as unknown as { quill?: Quill })?.quill
  }
  await vi.waitFor(() => expect(editorQuill()).toBeTruthy(), { timeout: 10000, interval: 50 })
  await flushPromises()
  return { wrapper, quill: editorQuill()! }
}

const saved = (w: VueWrapper): string =>
  (w.emitted('update:modelValue')?.at(-1)?.[0] as string | undefined) ?? ''

const display = (html: string) => mount(RichTextContent, { props: { content: html } })

/** Selects text, then clicks a toolbar control the way a user would. */
async function apply(
  w: VueWrapper,
  quill: Quill,
  control: string | DOMWrapper<Element>,
  from = 0,
  length = 4,
) {
  quill.setSelection(from, length, 'user')
  await (typeof control === 'string' ? w.get(control) : control).trigger('click')
  await flushPromises()
}

describe('RichTextEditor round trips', { timeout: 15000 }, () => {
  it('returns a heading to a plain paragraph when Normal is chosen', async () => {
    const { wrapper: w, quill } = await mountEditor()
    quill.setText('Heading line\n', 'user')
    await apply(w, quill, '.ql-header .ql-picker-item[data-value="2"]')
    expect(saved(w)).toMatch(/^<h2>Heading(&nbsp;| )line<\/h2>$/)

    // Normal is Quill's empty option; it used to save as <undefined>Heading line</undefined>
    const normal = w.findAll('.ql-header .ql-picker-item').find((i) => !i.attributes('data-value'))!
    await apply(w, quill, normal)
    expect(saved(w)).toMatch(/^<p>Heading(&nbsp;| )line<\/p>$/)
    expect(display(saved(w)).html()).not.toContain('undefined')
  })

  it('saves and displays bold, italic, underline, strikethrough, and both list types', async () => {
    const { wrapper: w, quill } = await mountEditor()
    quill.setText('Bold Ital Undr Strk\nfirst\nsecond\n', 'user')
    await apply(w, quill, '.ql-bold', 0, 4)
    await apply(w, quill, '.ql-italic', 5, 4)
    await apply(w, quill, '.ql-underline', 10, 4)
    await apply(w, quill, '.ql-strike', 15, 4)
    await apply(w, quill, '.ql-list[value="ordered"]', 20, 1)
    await apply(w, quill, '.ql-list[value="bullet"]', 26, 1)

    const shown = display(saved(w))
    expect(shown.get('strong').text()).toBe('Bold')
    expect(shown.get('em').text()).toBe('Ital')
    expect(shown.get('u').text()).toBe('Undr')
    expect(shown.get('s').text()).toBe('Strk')
    expect(shown.get('ol li').text()).toBe('first')
    expect(shown.get('ul li').text()).toBe('second')
  })

  it('inserts an https link through the tooltip, kept inside the editor', async () => {
    const { wrapper: w, quill } = await mountEditor()
    quill.setText('Read the policy\n', 'user')
    await apply(w, quill, '.ql-link', 9, 6)

    const tooltip = quill.theme.tooltip
    expect(tooltip.root.classList).toContain('ql-editing')
    // Bounded by the editor container rather than the page, so a card edge cannot clip it
    expect(tooltip.boundsContainer).toBe(w.get('.rich-text-editor-container').element)

    const input = tooltip.root.querySelector('input[type="text"]') as HTMLInputElement
    input.value = 'https://example.org/policy'
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await flushPromises()

    const link = display(saved(w)).get('a')
    expect(link.text()).toBe('policy')
    expect(link.attributes('href')).toBe('https://example.org/policy')
  })

  it('keeps full-preset alignment, indent, and subscript through display', async () => {
    const { wrapper: w, quill } = await mountEditor({ toolbar: 'full' })
    quill.setText('Centred H2O\n', 'user')
    quill.formatLine(0, 1, 'align', 'center', 'user')
    quill.formatLine(0, 1, 'indent', 1, 'user')
    await apply(w, quill, '.ql-script[value="sub"]', 9, 1)

    const paragraph = display(saved(w)).get('p')
    expect(paragraph.classes()).toEqual(expect.arrayContaining(['ql-align-center', 'ql-indent-1']))
    expect(paragraph.get('sub').text()).toBe('2')
  })

  describe('images', () => {
    const pick = async (w: VueWrapper, file: File) => {
      const input = w.get('[data-testid="rich-text-editor-image-input"]')
      Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
      await input.trigger('change')
      // FileReader resolves on a later task
      await new Promise((r) => setTimeout(r, 20))
      await flushPromises()
    }
    const file = (bytes: number, type: string, name = 'a.png') =>
      new File([new Uint8Array(bytes)], name, { type })

    it('offers Insert Image only when enabled', async () => {
      const { wrapper: plain } = await mountEditor()
      expect(plain.find('.ql-image').exists()).toBe(false)
      await teardown(plain)
      const { wrapper: w } = await mountEditor({ image: true })
      expect(w.find('.ql-image').exists()).toBe(true)
    })

    it('opens the file picker from Insert Image, limited to the allowed types', async () => {
      const { wrapper: w } = await mountEditor({ image: true })
      const input = w.get('[data-testid="rich-text-editor-image-input"]')
      const click = vi
        .spyOn(input.element as HTMLInputElement, 'click')
        .mockImplementation(() => {})
      await w.get('.ql-image').trigger('click')
      expect(click).toHaveBeenCalled()
      expect(input.attributes('accept')).toBe('image/png,image/jpeg,image/gif,image/webp')
    })

    it('embeds a 300 KB PNG and displays it after sanitizing', async () => {
      const { wrapper: w, quill } = await mountEditor({ image: true })
      quill.setText('Floor plan\n', 'user')
      quill.setSelection(10, 0, 'user')
      await pick(w, file(300 * 1024, 'image/png'))

      expect(w.find('[data-testid="rich-text-editor-image-error"]').exists()).toBe(false)
      const img = display(saved(w)).get('img')
      expect(img.attributes('src')).toMatch(/^data:image\/png;base64,/)
    })

    it.each([
      ['a 3 MB image', 3 * 1024 * 1024, 'image/png'],
      ['a PDF', 1000, 'application/pdf'],
    ])('rejects %s with an error alert and inserts nothing', async (_label, bytes, type) => {
      const { wrapper: w, quill } = await mountEditor({ image: true })
      quill.setText('Notes\n', 'user')
      await pick(w, file(bytes, type))

      const alert = w.get('[data-testid="rich-text-editor-image-error"]')
      expect(alert.text()).toBe(EDITOR_IMAGE_ERROR)
      expect(alert.classes()).toContain('app-alert--error')
      expect(quill.getSemanticHTML()).not.toContain('<img')
    })
  })
})
