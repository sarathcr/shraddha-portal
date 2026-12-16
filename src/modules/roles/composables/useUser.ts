import { ref, type Ref } from 'vue'
import { useAppToast } from '@/shared/composables/useAppToast'
import type { User, OptionItem } from '@/modules/roles/types/user.types'
import type { ApiResponse } from '@/shared/types'
import type { DataTableFilterMeta, DataTableSortMeta } from '@/shared/types/baseTable.types'
import { api } from '@/shared/constants'
import { refreshSignedInUser } from '@/modules/profile/composables/useProfile'
import { formatDateForAPI } from '@/shared/utils/dateUtils'
import { buildFilterMap } from '@/shared/utils/filterUtils'
import { UserService, getApiErrorMessage } from '../services/userService'

type LazyLoadEvent = {
  first: number
  rows: number
  filters: DataTableFilterMeta | undefined
  sortField?: string | ((item: unknown) => string) | null
  sortOrder?: 0 | 1 | -1 | null
  multiSortMeta?: DataTableSortMeta[] | null
}

export const useUsers = (): {
  users: Ref<User[]>
  roles: Ref<OptionItem[]>
  teams: Ref<OptionItem[]>
  isLoading: Ref<boolean>
  loadError: Ref<string | null>
  totalRecords: Ref<number>
  pageNumber: Ref<number>
  pageSize: Ref<number>
  editingRows: Ref<User[]>
  statusOptions: { label: string; value: string }[]
  fetchInitialData: () => Promise<void>
  onLazyLoad: (event: LazyLoadEvent) => Promise<void>
  createUser: (payload: User) => Promise<boolean>
  editUser: (newData: User) => Promise<boolean>
  deleteUser: (user: User) => Promise<boolean>
  deleteUsers: (users: User[]) => Promise<{ succeeded: number; failed: number }>
  onStatusToggle: (user: User, newStatus: boolean) => Promise<boolean>
  refreshUsers: () => Promise<void>
} => {
  const toast = useAppToast()
  const users = ref<User[]>([])
  const roles = ref<OptionItem[]>([])
  const teams = ref<OptionItem[]>([])
  const isLoading = ref<boolean>(false)
  const loadError = ref<string | null>(null)
  const totalRecords = ref<number>(0)
  const pageNumber = ref<number>(1)
  const pageSize = ref<number>(10)
  const editingRows = ref<User[]>([])
  const lastLazyLoadEvent = ref<LazyLoadEvent | null>(null)

  const statusOptions = [
    { label: 'Active', value: 'true' },
    { label: 'Inactive', value: 'false' },
  ]

  const onStatusToggle = async (user: User, newStatus: boolean): Promise<boolean> => {
    try {
      const msg = await UserService.toggleStatus(user.id || '', newStatus)
      toast.add({ severity: 'success', summary: 'Success', detail: msg, life: 3000 })
      return true
    } catch (error) {
      const detail = getApiErrorMessage(error, 'Failed to update user status.')
      toast.add({ severity: 'error', summary: 'Error', detail, life: 4000 })
      return false
    }
  }

  const buildQueryPayload = (event: LazyLoadEvent) => {
    const filterMap = buildFilterMap(event.filters)
    const searchFilter = event.filters?.search as { value?: unknown } | undefined
    if (searchFilter?.value !== undefined && searchFilter.value !== '') {
      filterMap.search = String(searchFilter.value)
    }
    return {
      pagination: {
        pageNumber: event.first / event.rows + 1,
        pageSize: event.rows,
      },
      multiSortedColumns: event.sortField
        ? [{ active: event.sortField as string, direction: event.sortOrder === 1 ? 'asc' : 'desc' }]
        : [],
      filterMap,
    }
  }

  const onLazyLoad = async (event: LazyLoadEvent): Promise<void> => {
    isLoading.value = true
    loadError.value = null
    lastLazyLoadEvent.value = event
    try {
      const payload = buildQueryPayload(event)
      const res = await api.post<ApiResponse<User[]>>('/users/pagination', payload)
      if (res.data.succeeded && res.data.data) {
        users.value = res.data.data.map((user: User) => ({ ...user, dob: user.dob }))
        totalRecords.value = res.data.totalRecords ?? 0
        pageNumber.value = res.data.pageNumber ?? 1
        pageSize.value = res.data.pageSize ?? 0
      } else {
        loadError.value = res.data?.message || 'Failed to load user data.'
        users.value = []
        totalRecords.value = 0
        toast.add({ severity: 'error', summary: 'Error', detail: loadError.value, life: 3000 })
      }
    } catch (error) {
      loadError.value = getApiErrorMessage(error, 'An error occurred while fetching users.')
      toast.add({ severity: 'error', summary: 'Error', detail: loadError.value, life: 3000 })
    } finally {
      isLoading.value = false
    }
  }

  const refreshUsers = async (): Promise<void> => {
    await onLazyLoad(
      lastLazyLoadEvent.value || {
        first: 0,
        rows: pageSize.value,
        filters: undefined,
        sortField: null,
        sortOrder: null,
      },
    )
  }

  const fetchInitialData = async (): Promise<void> => {
    try {
      const lookups = await UserService.fetchInitialLookups()
      roles.value = lookups.roles
      teams.value = lookups.teams
    } catch (error) {
      console.error(error)
    }
  }

  const createUser = async (payload: User): Promise<boolean> => {
    try {
      const formatted = {
        ...payload,
        dob: payload.dob ? formatDateForAPI(new Date(payload.dob)) : null,
        TeamID: payload.team,
        RoleID: payload.role,
      }
      await UserService.createUser(formatted)
      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: 'User created successfully.',
        life: 3000,
      })
      await refreshUsers()
      return true
    } catch (error) {
      const detail = getApiErrorMessage(error, 'Failed to create user.')
      toast.add({ severity: 'error', summary: 'Error', detail, life: 3000 })
      return false
    }
  }

  const editUser = async (newData: User): Promise<boolean> => {
    try {
      const formatted = {
        ...newData,
        dob: newData.dob ? formatDateForAPI(new Date(newData.dob)) : null,
        id: newData.id,
        teamId: newData.teamId,
        roleId: newData.roleId,
      }
      await UserService.updateUser(newData.id || '', formatted)
      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: 'User updated successfully.',
        life: 3000,
      })
      // The edited user may be the signed-in user, so their roles must apply without a new login.
      // Always refresh: matching the edited user to the session by id or email is unreliable.
      await refreshSignedInUser()
      if (lastLazyLoadEvent.value) await onLazyLoad(lastLazyLoadEvent.value)
      return true
    } catch (error) {
      const detail = getApiErrorMessage(error, 'An unexpected error occurred. Please try again.')
      toast.add({ severity: 'error', summary: 'Error', detail, life: 3000 })
      return false
    }
  }

  const deleteUser = async (user: User): Promise<boolean> => {
    try {
      await UserService.deleteUser(user.id || '')
      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: 'User deleted successfully.',
        life: 3000,
      })
      if (lastLazyLoadEvent.value) await onLazyLoad(lastLazyLoadEvent.value)
      return true
    } catch (error) {
      const detail = getApiErrorMessage(error, 'Failed to delete user.')
      toast.add({ severity: 'error', summary: 'Error', detail, life: 3000 })
      return false
    }
  }

  const deleteUsers = async (
    selectedUsers: User[],
  ): Promise<{ succeeded: number; failed: number }> => {
    const userIds = selectedUsers.map((user) => String(user.id ?? '')).filter(Boolean)
    if (!userIds.length) return { succeeded: 0, failed: selectedUsers.length }

    try {
      const response = await UserService.bulkDeleteUsers(userIds)
      if (!response.succeeded || !response.data) {
        throw new Error(response.message || 'Bulk delete failed.')
      }

      const deletedIds = new Set(response.data.deletedUserIds)
      users.value = users.value.filter((user) => !deletedIds.has(String(user.id)))
      totalRecords.value = Math.max(0, totalRecords.value - response.data.deletedCount)
      await refreshUsers()

      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: response.message || `${response.data.deletedCount} users deleted successfully.`,
        life: 3000,
      })
      return { succeeded: response.data.deletedCount, failed: 0 }
    } catch (error) {
      const detail = getApiErrorMessage(error, 'Failed to delete selected users.')
      toast.add({ severity: 'error', summary: 'Error', detail, life: 5000 })
      return { succeeded: 0, failed: selectedUsers.length }
    }
  }

  return {
    users,
    roles,
    teams,
    isLoading,
    loadError,
    totalRecords,
    pageNumber,
    pageSize,
    editingRows,
    statusOptions,
    onStatusToggle,
    fetchInitialData,
    onLazyLoad,
    createUser,
    editUser,
    deleteUser,
    deleteUsers,
    refreshUsers,
  }
}
