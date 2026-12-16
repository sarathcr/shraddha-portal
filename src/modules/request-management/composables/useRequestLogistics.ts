import { computed, ref, watch, type Ref } from 'vue'
import type { RequestType } from '@/modules/request-types/types/requestType.types'
import type { EventLogisticsDto } from '@/modules/request-management/types/request.types'
import {
  noLogisticsErrors,
  validateLogistics,
  type LogisticsRules,
  type ScheduleField,
} from '@/modules/request-management/utils/validateLogistics'

/** Venue and schedule for request types that require event logistics. */
export function useRequestLogistics(
  selectedType: Readonly<Ref<RequestType | undefined>>,
  rules: LogisticsRules = {},
) {
  const venue = ref('')
  const startAt = ref<Date | null>(null)
  const endAt = ref<Date | null>(null)
  const logisticsErrors = ref(noLogisticsErrors())
  const requiresLogistics = computed(() => selectedType.value?.requiresEventLogistics === true)

  watch(venue, () => (logisticsErrors.value.venue = ''))

  // Schedule fields that have had focus keep showing their error while the value changes
  const focused = new Set<ScheduleField>()
  const showError = (field: ScheduleField) =>
    (logisticsErrors.value[field] = validateLogistics(values(), rules)[field])
  const refreshError = (field: ScheduleField) =>
    focused.has(field) ? showError(field) : (logisticsErrors.value[field] = '')

  const onScheduleFocus = (field: ScheduleField) => {
    focused.add(field)
    showError(field)
  }

  watch(startAt, () => {
    refreshError('startAt')
    // The end is checked against the start, so its message can change too
    if (focused.has('endAt')) showError('endAt')
  })
  watch(endAt, () => refreshError('endAt'))

  // Switching between two logistics types leaves `requiresLogistics` true, so values are kept
  watch(requiresLogistics, (required) => {
    if (required) return
    focused.clear()
    venue.value = ''
    startAt.value = null
    endAt.value = null
    logisticsErrors.value = noLogisticsErrors()
  })

  const values = () => ({ venue: venue.value, startAt: startAt.value, endAt: endAt.value })

  const validateLogisticsFields = (): boolean => {
    logisticsErrors.value = requiresLogistics.value
      ? validateLogistics(values(), rules)
      : noLogisticsErrors()
    return Object.values(logisticsErrors.value).every((message) => !message)
  }

  /** The values to submit; call only after validation has passed. */
  const toLogisticsDto = (): EventLogisticsDto | undefined =>
    requiresLogistics.value ? (values() as EventLogisticsDto) : undefined

  return {
    venue,
    startAt,
    endAt,
    logisticsErrors,
    requiresLogistics,
    disallowPast: rules.disallowPast === true,
    validateLogisticsFields,
    onScheduleFocus,
    toLogisticsDto,
  }
}
