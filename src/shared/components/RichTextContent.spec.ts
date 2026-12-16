import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import RichTextContent from './RichTextContent.vue'

const render = (content?: string | null) => mount(RichTextContent, { props: { content } })

describe('RichTextContent.vue', () => {
  it('removes event handlers without running them', () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {})
    const wrapper = render('<p>Safe</p><img src=x onerror="alert(1)">')
    expect(wrapper.html()).not.toContain('onerror')
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).toBe('Safe')
    expect(alertSpy).not.toHaveBeenCalled()
  })

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
  ])('removes the unsafe URL %s but keeps the link text', (href) => {
    const wrapper = render(`<a href="${href}">link</a>`)
    expect(wrapper.find('a').attributes('href')).toBeUndefined()
    expect(wrapper.text()).toBe('link')
  })

  it.each([
    '<script>alert(1)</script>',
    '<iframe src="https://evil.example"></iframe>',
    '<style>body{display:none}</style>',
    '<form action="https://evil.example"><input name="password"></form>',
    '<svg onload="alert(1)"></svg>',
  ])('removes %s', (html) => {
    const wrapper = render(`<p>Kept</p>${html}`)
    expect(wrapper.text()).toBe('Kept')
    expect(wrapper.find('script, iframe, style, form, input, svg').exists()).toBe(false)
  })

  it('removes inline styles and classes', () => {
    const wrapper = render('<p style="position:fixed" class="evil" onclick="x()">Text</p>')
    expect(wrapper.find('p').attributes()).toEqual({})
  })

  it('preserves the formatting the editor produces', () => {
    const html =
      '<h2>Heading</h2><h3>Sub</h3><p><strong>Bold</strong> <em>Italic</em> <u>Under</u> <s>Strike</s></p>' +
      '<ul><li>Bullet</li></ul><ol><li>Number</li></ol>' +
      '<p><a href="https://example.com" rel="noopener noreferrer" target="_blank">Link</a></p>'
    expect(render(html).find('div').element.innerHTML).toBe(html)
  })

  it('turns the editor non-breaking spaces into normal spaces so text can wrap', () => {
    const wrapper = render('<p>Please&nbsp;attach&nbsp;<strong>the&nbsp;quote</strong></p>')
    expect(wrapper.find('div').element.innerHTML).toBe(
      '<p>Please attach <strong>the quote</strong></p>',
    )
  })

  it('keeps mailto links', () => {
    expect(render('<a href="mailto:a@example.com">Mail</a>').find('a').attributes('href')).toBe(
      'mailto:a@example.com',
    )
  })

  it('renders messages as formatted text, not literal tags', () => {
    const wrapper = render('<p>Approved as per <strong>policy</strong></p>')
    expect(wrapper.text()).toBe('Approved as per policy')
    expect(wrapper.find('strong').text()).toBe('policy')
  })

  it('shows plain text as it is, and renders nothing for empty content', () => {
    expect(render('Plain note').text()).toBe('Plain note')
    expect(render(null).text()).toBe('')
    expect(render(undefined).text()).toBe('')
  })

  it('re-sanitizes when the content changes', async () => {
    const wrapper = render('<p>First</p>')
    await wrapper.setProps({ content: '<img src=x onerror="alert(1)"><p>Second</p>' })
    expect(wrapper.html()).not.toContain('onerror')
    expect(wrapper.text()).toBe('Second')
  })

  it('marks its root so the shared formatting styles apply', () => {
    expect(render('<ul><li>A</li></ul>').find('.rich-text-content ul').exists()).toBe(true)
  })

  describe('images', () => {
    const PNG =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

    it('keeps an embedded PNG and an https image, with alt text', () => {
      const wrapper = render(
        `<p><img src="${PNG}" alt="Chart"></p><p><img src="https://cdn.example.org/a.png"></p>`,
      )
      const imgs = wrapper.findAll('img')
      expect(imgs).toHaveLength(2)
      expect(imgs[0]!.attributes('src')).toBe(PNG)
      expect(imgs[0]!.attributes('alt')).toBe('Chart')
      expect(imgs[1]!.attributes('src')).toBe('https://cdn.example.org/a.png')
    })

    it.each([
      ['a javascript: source', '<img src="javascript:alert(1)">'],
      ['an http source', '<img src="http://example.org/a.png">'],
      ['an SVG data URL', '<img src="data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9ImFsZXJ0KDEpIj4=">'],
      ['a non-image data URL', '<img src="data:text/html;base64,PHNjcmlwdD4=">'],
    ])('removes an image with %s', (_label, html) => {
      const wrapper = render(`<p>Before</p>${html}`)
      expect(wrapper.find('img').exists()).toBe(false)
      expect(wrapper.html()).not.toMatch(/javascript:|data:text|svg\+xml|http:/)
    })

    it('keeps a safe image but strips its event handler, without running it', () => {
      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {})
      const wrapper = render(`<img src="${PNG}" onerror="alert(1)" onload="alert(2)">`)
      expect(wrapper.find('img').attributes('src')).toBe(PNG)
      expect(wrapper.html()).not.toMatch(/onerror|onload/)
      expect(alertSpy).not.toHaveBeenCalled()
    })

    it('keeps src only on images', () => {
      expect(render(`<span src="${PNG}">x</span>`).find('span').attributes('src')).toBeUndefined()
    })
  })

  it('keeps Quill alignment and indent classes, and no others', () => {
    const wrapper = render(
      '<p class="ql-align-center ql-indent-2 evil">Centred</p><p class="ql-align-left">x</p><p class="ql-indent-9">y</p>',
    )
    const [centred, left, deep] = wrapper.findAll('p')
    expect(centred!.classes()).toEqual(['ql-align-center', 'ql-indent-2'])
    expect(left!.attributes('class')).toBeUndefined()
    expect(deep!.attributes('class')).toBeUndefined()
  })

  it('keeps subscript and superscript', () => {
    const wrapper = render('<p>H<sub>2</sub>O and x<sup>2</sup></p>')
    expect(wrapper.find('sub').text()).toBe('2')
    expect(wrapper.find('sup').text()).toBe('2')
  })

  it('shows the blank lines Quill saves as empty paragraphs', () => {
    const wrapper = render('<p>Line one</p><p></p><p>Line three</p>')
    const paragraphs = wrapper.findAll('p')
    expect(paragraphs).toHaveLength(3)
    expect(paragraphs[1]!.find('br').exists()).toBe(true)
  })
})
