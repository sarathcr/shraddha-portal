import { describe, expect, it } from 'vitest'
import { initials } from './nameUtils'

describe('initials', () => {
  it('returns up to two uppercase initials', () => {
    expect(initials('Nisha Rao')).toBe('NR')
    expect(initials('aarav kumar mehta')).toBe('AK')
    expect(initials('Sana')).toBe('S')
  })

  it('returns an em dash for a blank name', () => {
    expect(initials('  ')).toBe('—')
  })
})
