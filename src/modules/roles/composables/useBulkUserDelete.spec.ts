import { describe, expect, it, vi } from 'vitest'
import { useBulkUserDelete } from './useBulkUserDelete'
import type { User } from '@/modules/roles/types/user.types'

const users: User[] = [
  { id: '12', name: 'One', employeeId: '1', email: 'one@example.com', isActive: true },
  { id: '15', name: 'Two', employeeId: '2', email: 'two@example.com', isActive: true },
]

describe('useBulkUserDelete', () => {
  it('clears selection and closes the dialog after success', async () => {
    const deleteUsers = vi.fn().mockResolvedValue({ succeeded: 2, failed: 0 })
    const state = useBulkUserDelete(deleteUsers)
    state.selectedUsers.value = users

    await state.confirmBulkDelete()

    expect(deleteUsers).toHaveBeenCalledOnce()
    expect(state.selectedUsers.value).toEqual([])
    expect(state.bulkDeleteDialogVisible.value).toBe(false)
  })

  it('preserves selection and cancels loading after failure', async () => {
    const deleteUsers = vi.fn().mockResolvedValue({ succeeded: 0, failed: 2 })
    const state = useBulkUserDelete(deleteUsers)
    state.selectedUsers.value = users

    await state.confirmBulkDelete()

    expect(state.selectedUsers.value).toEqual(users)
    expect(state.isBulkDeleting.value).toBe(false)
  })

  it('prevents duplicate submissions while pending', async () => {
    let finish: (value: { succeeded: number; failed: number }) => void = () => {}
    const deleteUsers = vi.fn().mockReturnValue(
      new Promise((resolve) => {
        finish = resolve
      }),
    )
    const state = useBulkUserDelete(deleteUsers)
    state.selectedUsers.value = users

    const first = state.confirmBulkDelete()
    await state.confirmBulkDelete()
    expect(deleteUsers).toHaveBeenCalledOnce()

    finish({ succeeded: 2, failed: 0 })
    await first
  })

  it('does not submit an empty selection', async () => {
    const deleteUsers = vi.fn()
    const state = useBulkUserDelete(deleteUsers)

    await state.confirmBulkDelete()

    expect(deleteUsers).not.toHaveBeenCalled()
  })
})
