import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import type { User } from '@/modules/roles/types/user.types'

const mocks = vi.hoisted(() => ({
  updateUser: vi.fn(),
  refreshSignedInUser: vi.fn(),
}))

vi.mock('../services/userService', () => ({
  UserService: { updateUser: mocks.updateUser },
  getApiErrorMessage: (_: unknown, fallback: string) => fallback,
}))
vi.mock('@/shared/composables/useAppToast', () => ({ useAppToast: () => ({ add: vi.fn() }) }))
vi.mock('@/shared/constants', () => ({ api: { post: vi.fn() } }))
vi.mock('@/modules/profile/composables/useProfile', () => ({
  refreshSignedInUser: mocks.refreshSignedInUser,
}))

const { useUsers } = await import('./useUser')

const user = (overrides: Partial<User> = {}): User =>
  ({
    id: 'user-1',
    name: 'Asha',
    email: 'asha@example.com',
    roles: ['Admin'],
    ...overrides,
  }) as User

describe('useUsers editUser', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mocks.updateUser.mockResolvedValue(undefined)
  })

  it('refreshes the signed-in user after any successful edit', async () => {
    await expect(useUsers().editUser(user())).resolves.toBe(true)
    await useUsers().editUser(user({ id: 'user-2' }))

    expect(mocks.refreshSignedInUser).toHaveBeenCalledTimes(2)
  })

  it('does not refresh when the update fails', async () => {
    mocks.updateUser.mockRejectedValue(new Error('nope'))

    await expect(useUsers().editUser(user())).resolves.toBe(false)
    expect(mocks.refreshSignedInUser).not.toHaveBeenCalled()
  })
})
