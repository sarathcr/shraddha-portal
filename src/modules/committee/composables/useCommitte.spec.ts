import { describe, expect, it, vi } from 'vitest'

const toastAdd = vi.hoisted(() => vi.fn())
vi.mock('primevue/usetoast', () => ({ useToast: () => ({ add: toastAdd }) }))
vi.mock('@/shared/constants', () => ({ committeeApi: { put: vi.fn() } }))
vi.mock('../services/committee.services', () => ({
  createCommittee: vi.fn(),
  deleteCommittee: vi.fn(),
  editCommittee: vi.fn(),
  getCommittee: vi.fn(),
  fetchRoles: vi.fn(),
  fetchUsers: vi.fn(),
}))

import { useCommittee } from './useCommitte'

describe('ensureNoOtherActive', () => {
  it('warns and returns false when another committee is active', () => {
    const { committee, ensureNoOtherActive } = useCommittee()
    committee.value = [
      { id: 'a', isActive: true },
      { id: 'b', isActive: false },
    ] as never
    expect(ensureNoOtherActive('b')).toBe(false)
    expect(toastAdd).toHaveBeenCalledWith(expect.objectContaining({ severity: 'warn' }))
  })

  it('allows the active committee itself', () => {
    toastAdd.mockClear()
    const { committee, ensureNoOtherActive } = useCommittee()
    committee.value = [{ id: 'a', isActive: true }] as never
    expect(ensureNoOtherActive('a')).toBe(true)
    expect(toastAdd).not.toHaveBeenCalled()
  })
})
