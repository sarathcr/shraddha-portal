import { ref, type Ref } from 'vue'
import type { CommitteeRole, CommitteeUser } from '@/modules/committee/types/committee.types'
import type { OptionItem } from '@/modules/roles/types/user.types'
import type { ApiResponse } from '@/shared/types'
import { fetchRoles, fetchUsers } from '../services/committee.services'

export const committeeUsers: Ref<CommitteeUser[]> = ref([])
export const committeeRoles: Ref<OptionItem[]> = ref([])
/** Tells a failed lookup apart from an empty result */
export const usersLookupFailed = ref(false)
export const rolesLookupFailed = ref(false)

/** Runs a lookup, flagging an error or an unsuccessful result without changing either */
const trackLookup = async <T>(
  failed: Ref<boolean>,
  request: () => Promise<ApiResponse<T>>,
): Promise<ApiResponse<T>> => {
  failed.value = false
  try {
    const response = await request()
    failed.value = !response?.succeeded
    return response
  } catch (error) {
    failed.value = true
    throw error
  }
}

export const getUsersData = async (): Promise<CommitteeUser[]> => {
  const users = await trackLookup<CommitteeUser[]>(usersLookupFailed, () =>
    fetchUsers(1, -1, { isActive: '= true' }),
  )
  if (users?.succeeded && users.data) {
    committeeUsers.value = users.data
    return users.data
  } else {
    committeeUsers.value = []
    return []
  }
}

export const getRolesData = async (): Promise<void> => {
  const roles = await trackLookup<CommitteeRole[]>(rolesLookupFailed, () => fetchRoles(-1, -1))
  if (roles?.succeeded && roles.data) {
    committeeRoles.value = roles.data.map((role: CommitteeRole) => ({
      label: role.roleName,
      value: role.id,
    }))
  } else {
    committeeRoles.value = []
  }
}
