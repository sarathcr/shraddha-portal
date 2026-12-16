import { describe, expect, it } from 'vitest'
import { groupRolePermissions } from './rolePermissionHelpers'

describe('groupRolePermissions', () => {
  it('groups permissions with known and fallback module labels', () => {
    expect(
      groupRolePermissions(
        [
          { moduleId: 'users', permissions: ['READ', 'UPDATE'] },
          { moduleId: 'reports', permissions: ['READ'] },
        ],
        { users: 'Users' },
      ),
    ).toEqual([
      { moduleName: 'Users', permissions: ['READ', 'UPDATE'] },
      { moduleName: 'Module ID reports', permissions: ['READ'] },
    ])
  })
})
