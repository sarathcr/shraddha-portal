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

const missingRolesMessage = (names: string[]): string => {
  const last = names[names.length - 1]
  const subject =
    names.length === 1
      ? `${last} role is`
      : `${names.slice(0, -1).join(', ')} and ${last} roles are`
  return `Committee cannot be created since the ${subject} missing.`
}

/** One message covering every unmet requirement, or an empty string when all are met */
const unmetRequirements = (users: CommitteeUser[]): string => {
  const missing = getMissingRequiredRoleNames(committeeRoles.value)
  const tooFew = filterAllowedCommitteeUsers(users).length < MIN_ELIGIBLE_MEMBERS
  if (!missing.length) return tooFew ? TOO_FEW_MEMBERS_MESSAGE : ''

  const message = missingRolesMessage(missing)
  return tooFew
    ? `${message} At least ${MIN_ELIGIBLE_MEMBERS} eligible members are also required.`
    : message
}

const evaluate = async (): Promise<string> => {
  try {
    const [, users] = await Promise.all([getRolesData(), getUsersData()])
    if (rolesLookupFailed.value || usersLookupFailed.value) return VERIFY_FAILED_MESSAGE
    return unmetRequirements(users)
  } catch (error) {
    console.error('Failed to verify committee requirements:', error)
    return VERIFY_FAILED_MESSAGE
  }
}

/** Whether a committee can be created, checked once when create permission is first held */
export function useCommitteeEligibility(canCreate: Ref<boolean>) {
  // null until both lookups have finished
  const result = ref<string | null>(null)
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
    isEligible: computed(() => result.value === ''),
    eligibilityMessage: computed(() => result.value ?? ''),
  }
}
