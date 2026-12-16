import { describe, expect, it } from 'vitest'
import { restoreEmptyLines } from './richTextLines'

describe('restoreEmptyLines', () => {
  it('turns the empty paragraphs Quill saves into blank lines', () => {
    expect(restoreEmptyLines('<p>one</p><p></p><p>three</p>')).toBe(
      '<p>one</p><p><br></p><p>three</p>',
    )
  })

  it('keeps alignment classes and handles empty headings', () => {
    expect(restoreEmptyLines('<p class="ql-align-center"></p><h2></h2>')).toBe(
      '<p class="ql-align-center"><br></p><h2><br></h2>',
    )
  })

  it('leaves content with text or existing breaks untouched', () => {
    const html = '<p>a<br>b</p><p><br></p>'
    expect(restoreEmptyLines(html)).toBe(html)
  })

  it('returns an empty string for missing content', () => {
    expect(restoreEmptyLines(null)).toBe('')
    expect(restoreEmptyLines(undefined)).toBe('')
  })
})
