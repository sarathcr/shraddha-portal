import { describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import type { User } from '@/modules/roles/types/user.types'
import { SUPER_ADMIN_LOCKED_REASON, useUserEditGuards } from './useUserEditGuards'

vi.mock('@/core/auth/authStore', () => ({ useAuthStore: () => ({ accessToken: 'token' }) }))
vi.mock('@/core/auth/tokenUtils', () => ({ getUserIdFromToken: () => 'me' }))

const user = (id: string, roles: string[]): User => ({
  id,
  name: id,
  employeeId: id,
  email: `${id}@x.com`,
  isActive: true,
  roles: roles.map((role) => ({ role, roleId: role })),
})

describe('useUserEditGuards', () => {
  it('blocks editing a Super Admin, whatever the spacing or case of the role name', () => {
    const { canEditUser } = useUserEditGuards(ref(true), ref(null))
    expect(canEditUser(user('a', ['Super Admin']))).toBe(false)
    expect(canEditUser(user('b', ['SuperAdmin', 'Normal User']))).toBe(false)
    expect(canEditUser(user('c', ['Admin']))).toBe(true)
  })

  it('blocks editing when the module grants no update permission', () => {
    const { canEditUser } = useUserEditGuards(ref(false), ref(null))
    expect(canEditUser(user('c', ['Admin']))).toBe(false)
  })

  it('flags only the signed-in user as editing self', () => {
    const editing = ref<User | null>(user('me', ['Admin']))
    const { isEditingSelf } = useUserEditGuards(ref(true), editing)
    expect(isEditingSelf.value).toBe(true)
    editing.value = user('other', ['Admin'])
    expect(isEditingSelf.value).toBe(false)
    editing.value = null
    expect(isEditingSelf.value).toBe(false)
  })
  it('blocks deleting a Super Admin and gives the reason Edit and Delete are disabled', () => {
    const { canDeleteUser, lockedReason } = useUserEditGuards(ref(true), ref(null))
    expect(canDeleteUser(user('a', ['Super Admin']))).toBe(false)
    expect(canDeleteUser(user('c', ['Admin']))).toBe(true)
    expect(lockedReason(user('a', ['Super Admin']))).toBe(SUPER_ADMIN_LOCKED_REASON)
    expect(lockedReason(user('c', ['Admin']))).toBeUndefined()
  })

  it('drops Super Admins from the bulk-delete selection', async () => {
    const selected = ref<User[]>([])
    useUserEditGuards(ref(true), ref(null), selected)
    selected.value = [user('a', ['Super Admin']), user('c', ['Admin'])]
    await nextTick()
    expect(selected.value.map((u) => u.id)).toEqual(['c'])
  })
})
