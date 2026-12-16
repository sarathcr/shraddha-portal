import { computed, ref, type Ref } from 'vue'
import { useAppToast } from '@/shared/composables/useAppToast'
import { fundGroupService } from '../services/fundGroupService'
import { getApiErrorMessage, getApiFieldErrors } from '../services/apiError'
import { selectableUsers } from '../utils/fundGroupMembership'
import {
  COORDINATOR_DELETE_REASON,
  LAST_MEMBER_DELETE_REASON,
} from '../utils/fundGroupMemberActions'
import type { FundCollectionUser, FundGroupDetailDto } from '../types/fundGroup.types'

export type MemberRole = 'Member' | 'Coordinator'
export type MemberDialogMode = 'add' | 'edit'

export interface MemberForm {
  userId: string
  role: MemberRole
}

/** The group with the member added or their role changed; the coordinator stays required */
const memberPayload = (current: FundGroupDetailDto, form: MemberForm, adding: boolean) => ({
  id: current.id,
  name: current.name,
  description: current.description,
  selectedUsers: adding ? [...current.selectedUsers, form.userId] : current.selectedUsers,
  coordinatorId: form.role === 'Coordinator' ? form.userId : current.coordinatorId,
})

/** A member is required, and the coordinator can't be demoted without a replacement */
const memberFormError = (current: FundGroupDetailDto, form: MemberForm): string | null => {
  if (!form.userId) return 'Select a member.'
  if (form.role !== 'Coordinator' && current.coordinatorId === form.userId)
    return 'A fund group needs a coordinator. Make another member the coordinator instead.'
  return null
}

const toOption = (user: FundCollectionUser) => ({
  label: `${user.name} (${user.email})`,
  value: user.id,
})

/** The coordinator and the only member stay; the guard repeats the menu's disabled rule */
const removalError = (current: FundGroupDetailDto, member: FundCollectionUser): string | null => {
  if (member.id === current.coordinatorId) return COORDINATOR_DELETE_REASON
  if (current.selectedUsers.length <= 1) return LAST_MEMBER_DELETE_REASON
  return null
}

/** Delete from the member row menu: confirm, then `PUT` the group without the member */
function useMemberRemoval(group: Ref<FundGroupDetailDto | null>, reload: () => Promise<void>) {
  const toast = useAppToast()
  const removeTarget = ref<FundCollectionUser | null>(null)

  const askRemove = (member: FundCollectionUser): void => {
    removeTarget.value = member
  }

  const confirmRemove = async (): Promise<void> => {
    const current = group.value
    const member = removeTarget.value
    removeTarget.value = null
    if (!current || !member) return
    const blocked = removalError(current, member)
    if (blocked) {
      toast.add({ severity: 'error', summary: 'Cannot remove', detail: blocked, life: 5000 })
      return
    }
    try {
      await fundGroupService.updateFundGroup(current.id, {
        id: current.id,
        name: current.name,
        description: current.description,
        selectedUsers: current.selectedUsers.filter((id) => id !== member.id),
        coordinatorId: current.coordinatorId,
      })
      toast.add({ severity: 'success', summary: 'Removed', detail: 'Member removed.', life: 3000 })
      await reload()
    } catch (err) {
      const detail = getApiErrorMessage(err, 'Unable to remove the member.')
      toast.add({ severity: 'error', summary: 'Remove failed', detail, life: 5000 })
    }
  }

  return { removeTarget, askRemove, confirmRemove }
}

/** Users in no fund group and not already in this one, so they can be added to it */
const useAvailableUsers = (
  group: Ref<FundGroupDetailDto | null>,
  users: Ref<FundCollectionUser[]>,
) =>
  computed(() =>
    selectableUsers(users.value, group.value?.id)
      .filter((user) => !group.value?.selectedUsers.includes(user.id))
      .map(toOption),
  )

/** Add and edit fund group members; every change is saved with `PUT /fund-groups/{id}` */
export function useFundGroupMembers(
  group: Ref<FundGroupDetailDto | null>,
  users: Ref<FundCollectionUser[]>,
  reload: () => Promise<void>,
) {
  const toast = useAppToast()
  const dialogMode = ref<MemberDialogMode | null>(null)
  const form = ref<MemberForm>({ userId: '', role: 'Member' })
  const formError = ref('')
  const saving = ref(false)

  const availableUsers = useAvailableUsers(group, users)

  const open = (mode: MemberDialogMode, member?: FundCollectionUser): void => {
    const isCoordinator = member && member.id === group.value?.coordinatorId
    form.value = { userId: member?.id ?? '', role: isCoordinator ? 'Coordinator' : 'Member' }
    formError.value = ''
    dialogMode.value = mode
  }

  const close = (): void => {
    dialogMode.value = null
  }

  const submit = async (): Promise<void> => {
    const current = group.value
    if (!current) return
    const invalid = memberFormError(current, form.value)
    if (invalid) {
      formError.value = invalid
      return
    }
    const adding = dialogMode.value === 'add'
    saving.value = true
    try {
      await fundGroupService.updateFundGroup(current.id, memberPayload(current, form.value, adding))
      const detail = adding ? 'Member added.' : 'Member updated.'
      toast.add({ severity: 'success', summary: 'Saved', detail, life: 3000 })
      close()
      await reload()
    } catch (err) {
      const taken = getApiFieldErrors(err).selectedUsers
      formError.value = taken ?? getApiErrorMessage(err, 'Unable to save the member.')
      // The user was added to another group meanwhile: refresh the picker
      if (taken) await reload()
    } finally {
      saving.value = false
    }
  }

  const removal = useMemberRemoval(group, reload)
  return { dialogMode, form, formError, saving, availableUsers, open, close, submit, ...removal }
}
