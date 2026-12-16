import { describe, expect, it } from 'vitest'
import { isRichTextEmpty, richTextToPlain } from './richText'

describe('isRichTextEmpty', () => {
  it.each([
    '',
    null,
    undefined,
    '   ',
    '<p></p>',
    '<p><br></p>',
    '<p>&nbsp;&nbsp;</p>',
    '<p>\u00a0</p>',
  ])('treats %j as empty', (html) => {
    expect(isRichTextEmpty(html)).toBe(true)
  })

  it.each(['Text', '<p>Text</p>', '<p>a&nbsp;b</p>'])('treats %j as having content', (html) => {
    expect(isRichTextEmpty(html)).toBe(false)
  })
})

describe('richTextToPlain', () => {
  it.each([
    [undefined, ''],
    [null, ''],
    ['', ''],
    ['<p><br></p>', ''],
    ['<p>&nbsp;</p>', ''],
    ['<p>Hello <strong>world</strong></p>', 'Hello world'],
    ['<p>One</p><p>Two</p>', 'One Two'],
    [
      '<p>Tom &amp; Jerry &lt;3 &quot;cheese&quot; &#39;yes&#39;</p>',
      'Tom & Jerry <3 "cheese" \'yes\'',
    ],
    ['<p>a&nbsp;&nbsp;b\n\n c</p>', 'a b c'],
  ])('turns %j into %j', (html, plain) => {
    expect(richTextToPlain(html)).toBe(plain)
  })
})
