import { describe, it, expect } from 'vitest'
import { getUserIdFromToken } from './tokenUtils'

const tokenWith = (payload: Record<string, unknown>) =>
  `header.${btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_')}.signature`

describe('getUserIdFromToken', () => {
  it('reads the .NET name identifier claim first', () => {
    const token = tokenWith({
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier': 'user-1',
      sub: 'other',
    })
    expect(getUserIdFromToken(token)).toBe('user-1')
  })

  it('falls back to nameid, sub and id', () => {
    expect(getUserIdFromToken(tokenWith({ nameid: 'n1' }))).toBe('n1')
    expect(getUserIdFromToken(tokenWith({ sub: 's1' }))).toBe('s1')
    expect(getUserIdFromToken(tokenWith({ id: 'i1' }))).toBe('i1')
  })

  it('returns null for missing, malformed or id-less tokens', () => {
    expect(getUserIdFromToken(null)).toBeNull()
    expect(getUserIdFromToken('not-a-jwt')).toBeNull()
    expect(getUserIdFromToken('a.%%%.c')).toBeNull()
    expect(getUserIdFromToken(tokenWith({ name: 'no id' }))).toBeNull()
  })
})
