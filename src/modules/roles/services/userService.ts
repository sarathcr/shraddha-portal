import axios from 'axios'
import type { ApiResponse } from '@/shared/types'
import type {
  BulkDeleteUsersRequest,
  BulkDeleteUsersResponse,
  User,
  OptionItem,
} from '@/modules/roles/types/user.types'
import type { Team } from '@/modules/roles/types/team.types'
import { api } from '@/shared/constants'
import { CommitteeRoles } from '@/shared/constants/committeeRoles.enum'
import { fetchActiveRoles } from '@/modules/roles/composables/useRole'

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { errorValue?: unknown; message?: unknown; errors?: unknown }
      | undefined
    if (typeof data?.errorValue === 'string' && data.errorValue.trim()) return data.errorValue
    if (typeof data?.message === 'string' && data.message.trim()) return data.message
  }
  if (error instanceof Error && error.message.trim()) return error.message
  return fallback
}

export const UserService = {
  async toggleStatus(userId: string, isActive: boolean): Promise<string> {
    const response = await api.put<{ message: string }>(`/users/${userId}/toggleStatus`, {
      isActive,
    })
    return response.data.message || 'User status updated successfully.'
  },

  async createUser(formattedPayload: Record<string, unknown>): Promise<void> {
    await api.post<ApiResponse<User>>('/users', formattedPayload)
  },

  async updateUser(userId: string, formattedPayload: Record<string, unknown>): Promise<void> {
    await api.put<ApiResponse<User>>(`/users/${userId}`, formattedPayload)
  },

  async deleteUser(userId: string): Promise<void> {
    await api.delete(`/users/${userId}`)
  },

  async bulkDeleteUsers(userIds: string[]): Promise<ApiResponse<BulkDeleteUsersResponse>> {
    const payload: BulkDeleteUsersRequest = { userIds }
    const response = await api.post<ApiResponse<BulkDeleteUsersResponse>>(
      '/users/bulk-delete',
      payload,
    )
    return response.data
  },

  async fetchInitialLookups(): Promise<{ roles: OptionItem[]; teams: OptionItem[] }> {
    const [activeRoles, teamsResponse] = await Promise.all([
      fetchActiveRoles(),
      api.post<ApiResponse<Team[]>>('/Departments/pagination', {
        pagination: { pageNumber: 1, pageSize: -1 },
        filterMap: { isActive: '= true' },
      }),
    ])

    const roles = activeRoles.map((role: OptionItem) => ({
      ...role,
      isCommitteeRole: Object.values(CommitteeRoles).includes(role.label as CommitteeRoles),
    }))

    const teams =
      teamsResponse.data.succeeded && teamsResponse.data.data
        ? teamsResponse.data.data.map((team: Team) => ({
            label: team.teamName ?? '',
            value: String(team.id),
          }))
        : []

    return { roles, teams }
  },
}
