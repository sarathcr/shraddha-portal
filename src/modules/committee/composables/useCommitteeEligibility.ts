import { computed, ref, watch, type Ref } from 'vue'
import type { CommitteeUser } from '@/modules/committee/types/committee.types'
import {
  filterAllowedCommitteeUsers,
  getMissingRequiredRoleNames,
} from '../utils/committeeFormHelpers'
import {
  committeeRoles,
  getRolesData,
  getUsersData,
  rolesLookupFailed,
  usersLookupFailed,
} from './useCommitteeLookups'

const MIN_ELIGIBLE_MEMBERS = 4
export const VERIFY_FAILED_MESSAGE =
  'Unable to verify committee requirements. Please refresh the page.'
export const TOO_FEW_MEMBERS_MESSAGE = `At least ${MIN_ELIGIBLE_MEMBERS} eligible members are required to create a committee.`

const unmetRequirements = (users: CommitteeUser[]): string[] => {
  const messages: string[] = []
  const missing = getMissingRequiredRoleNames(committeeRoles.value)
  if (missing.length) {
    messages.push(`Committee cannot be created. Missing role(s): ${missing.join(', ')}.`)
  }
  if (filterAllowedCommitteeUsers(users).length < MIN_ELIGIBLE_MEMBERS) {
    messages.push(TOO_FEW_MEMBERS_MESSAGE)
  }
  return messages
}

const evaluate = async (): Promise<string[]> => {
  try {
    const [, users] = await Promise.all([getRolesData(), getUsersData()])
    if (rolesLookupFailed.value || usersLookupFailed.value) return [VERIFY_FAILED_MESSAGE]
    return unmetRequirements(users)
  } catch (error) {
    console.error('Failed to verify committee requirements:', error)
    return [VERIFY_FAILED_MESSAGE]
  }
}

/** Whether a committee can be created, checked once when create permission is first held */
export function useCommitteeEligibility(canCreate: Ref<boolean>) {
  // null until both lookups have finished
  const result = ref<string[] | null>(null)
  let started = false

  watch(
    canCreate,
    async (allowed) => {
      if (!allowed || started) return
      started = true
      result.value = await evaluate()
    },
    { immediate: true },
  )

  return {
    isEligible: computed(() => result.value?.length === 0),
    eligibilityMessages: computed(() => result.value ?? []),
  }
}
