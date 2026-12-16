import { beforeEach, describe, expect, it, vi } from 'vitest'

const post = vi.hoisted(() => vi.fn())
vi.mock('@/shared/constants', () => ({ api: { post, delete: vi.fn(), put: vi.fn() } }))

import { UserService } from './userService'

describe('UserService.bulkDeleteUsers', () => {
  beforeEach(() => vi.clearAllMocks())

  it('sends one POST with string user IDs', async () => {
    post.mockResolvedValue({
      data: {
        succeeded: true,
        message: 'Users deleted.',
        data: { deletedCount: 2, deletedUserIds: ['12', '15'] },
      },
    })

    await UserService.bulkDeleteUsers(['12', '15'])

    expect(post).toHaveBeenCalledOnce()
    expect(post).toHaveBeenCalledWith('/users/bulk-delete', { userIds: ['12', '15'] })
  })
})
