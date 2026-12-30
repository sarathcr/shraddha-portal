import { computed, ref, watch, type Ref } from 'vue'
import { requestService } from '@/modules/request-management/services/requestService'
import { fetchAllRequestTypes } from './useRequestTypeOptions'

export const NO_PRESIDENT_MESSAGE = 'Request cannot be created since there is no active committee.'
export const NO_TYPES_MESSAGE = 'Request cannot be created since request types are missing.'
export const BOTH_MISSING_MESSAGE =
  'Request cannot be created since there is no active committee with a President and request types are missing.'
export const TYPES_REQUIRED_NOTE = 'An active request type is required to create a request.'
export const TYPES_AND_COMMITTEE_REQUIRED_NOTE =
  'An active request type and an active committee are required to create a request.'
export const VERIFY_FAILED_MESSAGE =
  'Unable to verify request requirements. Please refresh the page.'

/** One message covering every unmet requirement, or an empty string when all are met */
const evaluate = async (): Promise<string> => {
  try {
    const [flow, types] = await Promise.all([
      requestService.getDefaultFlow(),
      // A types lookup failure does not block creation, the form reports it when it loads
      fetchAllRequestTypes().catch((error) => {
        console.error('Failed to load request types:', error)
        return null
      }),
    ])
    const hasTypes = types === null || types.some((type) => type.isActive)
    if (!flow) return hasTypes ? NO_PRESIDENT_MESSAGE : BOTH_MISSING_MESSAGE
    return hasTypes ? '' : NO_TYPES_MESSAGE
  } catch (error) {
    console.error('Failed to verify request requirements:', error)
    return VERIFY_FAILED_MESSAGE
  }
}

/** Whether a request can be created, checked once when create permission is first held */
export function useRequestEligibility(canCreate: Ref<boolean>) {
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
