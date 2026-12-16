import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import TruncatedText from './TruncatedText.vue'

describe('TruncatedText', () => {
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
})
