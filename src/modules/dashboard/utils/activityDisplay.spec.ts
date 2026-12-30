import { describe, expect, it } from 'vitest'
import { activityText } from './activityDisplay'

describe('activityText', () => {
  it.each([
    ['<p>Budget <strong>approved</strong></p>', 'Budget approved'],
    ['&lt;p&gt;Budget&lt;/p&gt;', 'Budget'],
    ['<p>Tea &amp; snacks&nbsp;today</p>', 'Tea & snacks today'],
    ['<p>Shortened text</p><str', 'Shortened text'],
    ['Plain text, 5 < 6', 'Plain text, 5 < 6'],
    [null, ''],
  ])('turns %j into %j', (html, text) => expect(activityText(html)).toBe(text))
})
