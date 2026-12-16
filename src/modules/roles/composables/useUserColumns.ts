import { computed, type ComputedRef } from 'vue'
import type { User } from '@/modules/roles/types/user.types'
import type { ColumnDef } from '@/shared/types/baseTable.model'
import { CommitteeRoles } from '@/shared/constants/committeeRoles.enum'

export function useUserColumns(): {
  columns: ComputedRef<ColumnDef[]>
  isStatusDisabled: (row: User) => boolean
} {
  // Search is handled by the table's search box, so columns have no per-column filters
  const columns = computed((): ColumnDef[] => [
    { label: 'Name', key: 'name', required: true },
    { label: 'Employee ID', key: 'employeeId', required: true },
    { label: 'Date of Birth', key: 'dob', required: true },
    { label: 'Email', key: 'email', required: true },
    { label: 'Team', key: 'team', required: true },
    { label: 'Designation', key: 'designation' },
    { label: 'Role', key: 'roles', required: true },
    { label: 'Status', key: 'isActive' },
  ])

  const isStatusDisabled = (row: User): boolean => {
    if (!row) return false

    return row.roles && Array.isArray(row.roles)
      ? row.roles.some((role: unknown) =>
          Object.values(CommitteeRoles).includes(
            (typeof role === 'string' ? role : (role as { role?: string })?.role) as CommitteeRoles,
          ),
        )
      : false
  }

  return {
    columns,
    isStatusDisabled,
  }
}
