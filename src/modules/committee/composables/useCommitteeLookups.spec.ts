import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getRolesData,
  getUsersData,
  rolesLookupFailed,
  usersLookupFailed,
} from './useCommitteeLookups'
import { fetchRoles, fetchUsers } from '../services/committee.services'

vi.mock('../services/committee.services', () => ({ fetchRoles: vi.fn(), fetchUsers: vi.fn() }))

describe.each([
  ['getRolesData', getRolesData, fetchRoles, rolesLookupFailed],
  ['getUsersData', getUsersData, fetchUsers, usersLookupFailed],
] as const)('%s failure flag', (_name, getter, service, failed) => {
  beforeEach(() => vi.resetAllMocks())

  it('is set for an unsuccessful result and cleared by a later success', async () => {
    vi.mocked(service).mockResolvedValueOnce({ succeeded: false } as never)
    await getter()
    expect(failed.value).toBe(true)

    vi.mocked(service).mockResolvedValueOnce({ succeeded: true, data: [] } as never)
    await getter()
    expect(failed.value).toBe(false)
  })

  it('is set for a thrown error, which still propagates', async () => {
    vi.mocked(service).mockRejectedValueOnce(new Error('boom'))
    await expect(getter()).rejects.toThrow('boom')
    expect(failed.value).toBe(true)
  })
})
