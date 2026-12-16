import { ref } from 'vue'
import { api } from '@/shared/constants'
import type { ApiResponse } from '@/shared/types'
import type { PermissionOptions, Role } from '@/modules/roles/types/role.types'

const cachedActiveRoles = ref<PermissionOptions[] | null>(null)
const isFetchingActiveRoles = ref<boolean>(false)

export const fetchActiveRoles = async (
  forceRefetch: boolean = false,
): Promise<PermissionOptions[]> => {
  if (!forceRefetch && cachedActiveRoles.value) {
    return cachedActiveRoles.value
  }

  if (isFetchingActiveRoles.value) {
    return cachedActiveRoles.value || []
  }

  isFetchingActiveRoles.value = true

  try {
    const response = await api.post<ApiResponse<Role[]>>('/Roles/pagination', {
      pagination: { pageNumber: 1, pageSize: -1 },
      filterMap: { isActive: '= true' },
    })

    if (response.data.succeeded && response.data.data) {
      const rolesData = response.data.data.map((role: Role) => ({
        label: role.roleName,
        value: role.id,
      }))
      cachedActiveRoles.value = rolesData
      return rolesData
    }
    return []
  } catch (error) {
    console.error('Error fetching active roles for lookups:', error)
    return []
  } finally {
    isFetchingActiveRoles.value = false
  }
}
