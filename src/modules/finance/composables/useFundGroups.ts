import { computed, ref, type Ref } from 'vue'
import { useAppToast } from '@/shared/composables/useAppToast'
import { fundGroupService } from '../services/fundGroupService'
import { getApiErrorMessage, getApiFieldErrors } from '../services/apiError'
import { selectableUsers } from '../utils/fundGroupMembership'
import type {
  FundCollectionUser,
  FundGroupDto,
  FundGroupFormPayload,
} from '../types/fundGroup.types'

export type SaveResult = { ok: true } | { ok: false; fieldErrors: Record<string, string> }

/** Users selectable as fund group members, as `{ label, value }` options */
export const toUserOptions = (users: FundCollectionUser[]) =>
  users.map((user) => ({ label: `${user.name} (${user.email})`, value: user.id }))

/** The global fund group list (filtered by the optional search) and the selectable users */
function useFundGroupList(search: Ref<string>) {
  const groups = ref<FundGroupDto[]>([])
  const users = ref<FundCollectionUser[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  let latest = 0

  const fetchGroups = async (): Promise<void> => {
    const request = ++latest
    loading.value = true
    error.value = null
    try {
      const [groupList, userList] = await Promise.all([
        fundGroupService.getFundGroups(search.value),
        fundGroupService.getUsers(),
      ])
      if (request !== latest) return
      groups.value = groupList
      users.value = userList
    } catch (err) {
      if (request !== latest) return
      groups.value = []
      error.value = getApiErrorMessage(err, 'Failed to load fund groups.')
    } finally {
      if (request === latest) loading.value = false
    }
  }

  return { groups, users, loading, error, fetchGroups }
}

/** Fund Group listing: the global list, users, and CRUD with toasts and API error mapping */
export function useFundGroups(search: Ref<string> = ref('')) {
  const toast = useAppToast()
  const list = useFundGroupList(search)
  const { groups, users, loading, error, fetchGroups } = list

  const userOptions = computed(() => toUserOptions(users.value))
  /** Options for the member picker: unassigned users, plus the edited group's own members */
  const memberOptionsFor = (groupId?: string | null) =>
    toUserOptions(selectableUsers(users.value, groupId))
  const coordinatorName = (id: string | null): string =>
    (id && users.value.find((user) => user.id === id)?.name) || 'Not assigned'

  const notify = (severity: 'success' | 'error', summary: string, detail: string) =>
    toast.add({ severity, summary, detail, life: severity === 'error' ? 5000 : 3000 })

  /** `400` field errors are returned for the form; other failures show an error toast */
  const saveGroup = async (payload: FundGroupFormPayload): Promise<SaveResult> => {
    try {
      if (payload.id) await fundGroupService.updateFundGroup(payload.id, payload)
      else await fundGroupService.createFundGroup(payload)
      notify('success', 'Saved', payload.id ? 'Fund group updated.' : 'Fund group created.')
      await fetchGroups()
      return { ok: true }
    } catch (err) {
      const fieldErrors = getApiFieldErrors(err)
      // A user was taken by another group meanwhile: refresh the picker
      if (fieldErrors.selectedUsers) await fetchGroups()
      if (!Object.keys(fieldErrors).length)
        notify('error', 'Save failed', getApiErrorMessage(err, 'Unable to save the fund group.'))
      return { ok: false, fieldErrors }
    }
  }

  /** A `409` (recorded collections) keeps the group and shows the API message */
  const deleteGroup = async (id: string): Promise<boolean> => {
    try {
      await fundGroupService.deleteFundGroup(id)
      notify('success', 'Deleted', 'Fund group deleted.')
      await fetchGroups()
      return true
    } catch (err) {
      notify('error', 'Delete failed', getApiErrorMessage(err, 'Unable to delete the fund group.'))
      return false
    }
  }

  return {
    groups,
    users,
    userOptions,
    memberOptionsFor,
    loading,
    error,
    fetchGroups,
    coordinatorName,
    saveGroup,
    deleteGroup,
  }
}
