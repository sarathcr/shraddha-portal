import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import TruncatedText from './TruncatedText.vue'

describe('TruncatedText', () => {
  afterEach(() => vi.restoreAllMocks())
  it('capitalises the first letter and keeps the rest as typed', () => {
    expect(mount(TruncatedText, { props: { text: 'team outing at iPark' } }).text()).toBe(
      'Team outing at iPark',
    )
  })

  it('leaves emails and links untouched', () => {
    expect(mount(TruncatedText, { props: { text: 'asha@shraddha.com' } }).text()).toBe(
      'asha@shraddha.com',
    )
    expect(mount(TruncatedText, { props: { text: 'https://x.org' } }).text()).toBe('https://x.org')
  })

  it('renders empty for missing text', () => {
    expect(mount(TruncatedText, { props: { text: null } }).text()).toBe('')
  })

  it('truncates to one line within the given width', () => {
    const el = mount(TruncatedText, { props: { text: 'abc', maxWidth: '10rem' } }).get('span')
    expect(el.classes()).toContain('truncate')
    expect(el.attributes('style')).toContain('max-width: 10rem')
  })

  it('has its tooltip ready before the first hover, only when the text is cut', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100)
    const scrollWidth = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(300)
    const wrapper = mount(TruncatedText, { props: { text: 'short' } })
    const tooltip = (w = wrapper) =>
      (w.element as unknown as { $_ptooltipValue?: string }).$_ptooltipValue
    await wrapper.setProps({ text: 'a much longer text' })
    expect(tooltip()).toBe('A much longer text')
    scrollWidth.mockReturnValue(80)
    const short = mount(TruncatedText, { props: { text: 'short' } })
    await short.setProps({ text: 'also short' })
    expect(tooltip(short)).toBeUndefined()
  })
})
