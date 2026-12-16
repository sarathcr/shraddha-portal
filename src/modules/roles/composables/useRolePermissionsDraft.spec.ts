import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Role } from '@/modules/roles/types/role.types'
import { EMPTY_MODULE_SELECTION_MESSAGE, useRolePermissionsDraft } from './useRolePermissionsDraft'

const mocks = vi.hoisted(() => ({
  toastAdd: vi.fn(),
}))

vi.mock('@/shared/composables/useAppToast', () => ({
  useAppToast: () => ({ add: mocks.toastAdd }),
}))
vi.mock('@/core/permissions/permissionStore', () => ({
  usePermissionStore: () => ({
    moduleIdToNameMap: { '1': 'Users', '2': 'Roles' },
    availableModules: [
      { id: 1, module: 'Users' },
      { id: 2, module: 'Roles' },
    ],
  }),
}))

const makeRole = (id: string, modulePermissions: Role['modulePermissions']): Role => ({
  id,
  roleName: `Role ${id}`,
  description: '',
  isActive: true,
  isEligibleApprover: false,
  modulePermissions,
})

const setup = (editRole = vi.fn<(role: Role) => Promise<boolean>>()) => {
  const draft = useRolePermissionsDraft(editRole, { value: true })
  return { ...draft, editRole }
}

describe('useRolePermissionsDraft', () => {
  let roleA: Role
  let roleB: Role

  beforeEach(() => {
    vi.clearAllMocks()
    roleA = makeRole('a', [
      { moduleId: '1', permissions: ['READ', 'UPDATE'] },
      { moduleId: '2', permissions: ['READ'] },
    ])
    roleB = makeRole('b', [{ moduleId: '1', permissions: ['READ'] }])
  })

  it('resetPermissionDraft restores one role and leaves other roles alone', () => {
    const d = setup()
    d.initializePermissionDraft(roleA)
    d.initializePermissionDraft(roleB)
    d.setRoleModulePermissions('a', '1', [])
    d.setRoleModulePermissions('b', '2', ['DELETE'])

    d.resetPermissionDraft(roleA)

    expect(d.permissionDrafts.value.a).toEqual({ '1': ['READ', 'UPDATE'], '2': ['READ'] })
    expect(d.permissionsChanged(roleA)).toBe(false)
    expect(d.permissionDrafts.value.b).toEqual({ '1': ['READ'], '2': ['DELETE'] })
  })

  describe('when no module has a permission selected', () => {
    it('shows the validation toast, skips editRole and restores the saved values', async () => {
      const d = setup()
      d.initializePermissionDraft(roleA)
      d.setRoleModulePermissions('a', '1', [])
      d.setRoleModulePermissions('a', '2', [])
      expect(d.permissionsChanged(roleA)).toBe(true)

      await d.saveRolePermissions(roleA)

      expect(mocks.toastAdd).toHaveBeenCalledWith(
        expect.objectContaining({ severity: 'error', detail: EMPTY_MODULE_SELECTION_MESSAGE }),
      )
      expect(EMPTY_MODULE_SELECTION_MESSAGE).toBe('At least one module needs to be selected.')
      expect(d.editRole).not.toHaveBeenCalled()
      expect(d.permissionDrafts.value.a).toEqual({ '1': ['READ', 'UPDATE'], '2': ['READ'] })
      expect(d.permissionsChanged(roleA)).toBe(false)
      expect(d.savingPermissionsRoleId.value).toBeNull()
    })
  })

  describe('when saving with at least one module selected', () => {
    it('sends only modules that have permissions selected', async () => {
      const d = setup()
      d.editRole.mockResolvedValue(true)
      d.initializePermissionDraft(roleA)
      d.setRoleModulePermissions('a', '2', [])

      await d.saveRolePermissions(roleA)

      expect(mocks.toastAdd).not.toHaveBeenCalled()
      expect(d.editRole).toHaveBeenCalledWith({
        ...roleA,
        modulePermissions: [{ moduleId: '1', permissions: ['READ', 'UPDATE'] }],
      })
    })

    it('restores the saved values when editRole returns false', async () => {
      const d = setup()
      d.editRole.mockResolvedValue(false)
      d.initializePermissionDraft(roleB)
      d.setRoleModulePermissions('b', '1', ['READ', 'UPDATE', 'DELETE'])

      await d.saveRolePermissions(roleB)

      expect(d.editRole).toHaveBeenCalledOnce()
      expect(d.permissionDrafts.value.b).toEqual({ '1': ['READ'], '2': [] })
      expect(d.permissionsChanged(roleB)).toBe(false)
      expect(d.savingPermissionsRoleId.value).toBeNull()
    })

    it('restores the saved values and shows the fallback toast when editRole throws', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
      const d = setup()
      d.editRole.mockRejectedValue(new Error('network down'))
      d.initializePermissionDraft(roleB)
      d.setRoleModulePermissions('b', '1', ['READ', 'UPDATE'])

      await d.saveRolePermissions(roleB)

      expect(d.permissionDrafts.value.b).toEqual({ '1': ['READ'], '2': [] })
      expect(d.savingPermissionsRoleId.value).toBeNull()
      expect(mocks.toastAdd).toHaveBeenCalledWith(
        expect.objectContaining({ severity: 'error', detail: 'Failed to edit role.' }),
      )
      consoleError.mockRestore()
    })

    it('keeps the new values as the saved state after a successful save', async () => {
      const d = setup()
      d.editRole.mockResolvedValue(true)
      d.initializePermissionDraft(roleB)
      d.setRoleModulePermissions('b', '1', ['READ', 'UPDATE'])

      await d.saveRolePermissions(roleB)

      expect(d.permissionDrafts.value.b).toEqual({ '1': ['READ', 'UPDATE'], '2': [] })
      expect(d.savingPermissionsRoleId.value).toBeNull()

      // The refreshed role list now carries the saved values, which later resets use.
      const refreshed = makeRole('b', [{ moduleId: '1', permissions: ['READ', 'UPDATE'] }])
      d.setRoleModulePermissions('b', '1', ['READ'])
      d.resetPermissionDraft(refreshed)
      expect(d.permissionDrafts.value.b).toEqual({ '1': ['READ', 'UPDATE'], '2': [] })
    })

    it('keeps unsaved edits on other roles when a save fails', async () => {
      const d = setup()
      d.editRole.mockResolvedValue(false)
      d.initializePermissionDraft(roleA)
      d.initializePermissionDraft(roleB)
      d.setRoleModulePermissions('a', '1', ['READ'])
      d.setRoleModulePermissions('b', '2', ['CREATE'])

      await d.saveRolePermissions(roleA)
      expect(d.permissionDrafts.value.a).toEqual({ '1': ['READ', 'UPDATE'], '2': ['READ'] })

      d.setRoleModulePermissions('a', '1', [])
      d.setRoleModulePermissions('a', '2', [])
      await d.saveRolePermissions(roleA)

      expect(d.permissionDrafts.value.b).toEqual({ '1': ['READ'], '2': ['CREATE'] })
      expect(d.permissionsChanged(roleB)).toBe(true)
    })

    it('ignores a second save while one is in progress', async () => {
      let finish: (value: boolean) => void = () => {}
      const d = setup()
      d.editRole.mockReturnValue(new Promise<boolean>((resolve) => (finish = resolve)))
      d.initializePermissionDraft(roleB)
      d.setRoleModulePermissions('b', '1', ['READ', 'UPDATE'])

      const first = d.saveRolePermissions(roleB)
      expect(d.savingPermissionsRoleId.value).toBe('b')
      await d.saveRolePermissions(roleB)
      finish(true)
      await first

      expect(d.editRole).toHaveBeenCalledOnce()
    })
  })

  it('does nothing when nothing changed or the user cannot update', async () => {
    const editRole = vi.fn<(role: Role) => Promise<boolean>>()
    const readOnly = useRolePermissionsDraft(editRole, { value: false })
    readOnly.initializePermissionDraft(roleA)
    readOnly.setRoleModulePermissions('a', '1', [])
    await readOnly.saveRolePermissions(roleA)

    const d = setup(editRole)
    d.initializePermissionDraft(roleA)
    await d.saveRolePermissions(roleA)

    expect(editRole).not.toHaveBeenCalled()
    expect(mocks.toastAdd).not.toHaveBeenCalled()
  })
})
