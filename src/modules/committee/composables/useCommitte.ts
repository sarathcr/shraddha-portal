import { ref } from 'vue'
import { useAppToast } from '@/shared/composables/useAppToast'
import type { Committee } from '@/modules/committee/types/committee.types'
import type { ApiResponse } from '@/shared/types'
import {
  createCommittee,
  deleteCommittee,
  editCommittee,
  getCommittee,
} from '../services/committee.services'
import axios, { AxiosError } from 'axios'
import { committeeApi } from '@/shared/constants'
import { sortCommittees } from '../utils/committeeList'
import { committeeUsers, committeeRoles, getUsersData, getRolesData } from './useCommitteeLookups'

export { committeeUsers, committeeRoles, getUsersData, getRolesData }

const COMMITTEE_FETCH_SIZE = 1000
export const ACTIVE_COMMITTEE_WARNING =
  'Another committee is already active. Only one committee can be active at a time.'

export function useCommittee() {
  const toast = useAppToast()
  const committee = ref<Committee[]>([])
  const isLoading = ref<boolean>(false)
  const error = ref<string | null>(null)
  const ensureNoOtherActive = (committeeId?: string): boolean => {
    const anyOtherActive = committee.value.some((c) => c.isActive && c.id !== committeeId)
    if (anyOtherActive) {
      toast.add({
        severity: 'warn',
        summary: 'Warning',
        detail: ACTIVE_COMMITTEE_WARNING,
        life: 3000,
      })
    }
    return !anyOtherActive
  }

  const onStatusToggle = async (committeeItem: Committee, newStatus: boolean): Promise<boolean> => {
    if (newStatus && !ensureNoOtherActive(committeeItem.id)) return false

    try {
      const response = await committeeApi.put(`/${committeeItem.id}/toggleStatus`, {
        status: newStatus,
      })

      if (response && response.status === 200) {
        toast.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Committee status updated successfully.',
          life: 3000,
        })
        return true
      } else {
        return false
      }
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.errorValue) {
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: error.response.data.errorValue,
          life: 3000,
        })
      } else {
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to update committee status.',
          life: 3000,
        })
      }
      console.error('Error updating committee status:', error)
      return false
    }
  }

  const loadCommittees = async (search = ''): Promise<void> => {
    isLoading.value = true
    try {
      const response = await getCommittee(
        1,
        COMMITTEE_FETCH_SIZE,
        [],
        search.trim() ? { search: search.trim() } : {},
      )
      if (response?.succeeded) {
        committee.value = sortCommittees(response.data || [])
      } else {
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: response?.message || 'Failed to load committee data.',
          life: 3000,
        })
      }
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.data?.errorValue) {
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: error.response.data.errorValue,
          life: 3000,
        })
      } else {
        toast.add({
          severity: 'error',
          summary: 'Error',
          detail: 'An error occurred while fetching committee data.',
          life: 3000,
        })
      }
      console.error('API call failed:', error)
    } finally {
      isLoading.value = false
    }
  }

  const fetchInitialData = async (search = ''): Promise<void> => {
    // Users/roles lookups are loaded by the committee form when it opens (useCommitteeFormData).
    await loadCommittees(search)
  }

  const addCommittee = async (committeeItem: Committee): Promise<ApiResponse<Committee>> => {
    try {
      const response = await createCommittee(committeeItem)
      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: 'Committee created successfully',
        life: 3000,
      })
      return {
        data: response.data,
        message: 'Committee created successfully',
        succeeded: true,
        errors: null,
        pageNumber: 1,
        pageSize: 1,
        totalPages: 1,
        totalRecords: 1,
      }
    } catch (err: unknown) {
      let message = 'Failed to create committee'

      const axiosErr = err as AxiosError<{ errorValue?: string }>
      if (axiosErr.response?.data?.errorValue) {
        message = axiosErr.response.data.errorValue
      }

      toast.add({ severity: 'error', summary: 'Error', detail: message, life: 3000 })
      error.value = message

      return {
        data: undefined,
        message,
        succeeded: false,
        errors: [message],
        pageNumber: 0,
        pageSize: 0,
        totalPages: 0,
        totalRecords: 0,
      }
    }
  }
  const handleEdit = async (committeePayload: Committee): Promise<Committee | null> => {
    try {
      if (!committeePayload.id) throw new Error('Committee ID missing for edit')

      const response = await editCommittee(committeePayload.id, committeePayload)
      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: `Committee updated successfully.`,
        life: 3000,
      })
      return response
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error occurred'
      toast.add({
        severity: 'error',
        summary: 'Error',
        detail: message,
        life: 3000,
      })
      return null
    }
  }

  const handleDelete = async (id: string): Promise<{ success: boolean; message: string }> => {
    try {
      if (!id) throw new Error('Committee ID missing for delete')

      const response = await deleteCommittee(id)

      if (response.success) {
        await fetchInitialData()
        toast.add({
          severity: 'success',
          summary: 'success',
          detail: response.message || 'Committee deleted successfully.',
          life: 3000,
        })
        await loadCommittees()
        return { success: true, message: response.message || 'Committee deleted successfully.' }
      } else {
        toast.add({
          severity: 'error',
          summary: 'Delete Failed',
          detail: response.message || 'Failed to delete committee.',
          life: 3000,
        })
        return { success: false, message: response.message || 'Delete failed' }
      }
    } catch (error: unknown) {
      let errorMessage = 'An error occurred while deleting committee.'

      if (axios.isAxiosError(error)) {
        errorMessage =
          error.response?.data?.errorValue ||
          error.response?.data?.message ||
          error.message ||
          errorMessage
      } else if (error instanceof Error) {
        errorMessage = error.message
      }

      toast.add({
        severity: 'error',
        summary: 'Error',
        detail: errorMessage,
        life: 3000,
      })
      console.error('API call failed:', error)
      return { success: false, message: errorMessage }
    }
  }

  return {
    committee,
    committeeUsers,
    committeeRoles,
    addCommittee,
    handleEdit,
    handleDelete,
    onStatusToggle,
    ensureNoOtherActive,
    isLoading,
    fetchInitialData,
    loadCommittees,
  }
}
