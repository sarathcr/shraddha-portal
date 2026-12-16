import { computed, ref, watch, type Ref } from 'vue'
import type { RequestDto } from '@/modules/request-management/types/request.types'
import { toEditStages } from '@/modules/request-management/utils/requestPrefill'
import { parseWallClock } from '@/shared/utils/dateUtils'
import { sanitizeRichText } from '@/shared/utils/sanitizeRichText'
import type { RequestFormState } from './useRequestForm'

export const TYPE_UNAVAILABLE_WARNING =
  'The previous request type is no longer available. Select another.'

function applyFields(form: RequestFormState, request: RequestDto): void {
  form.title.value = request.title
  form.requesterEmail.value = request.creatorEmail
  form.descriptionHtml.value = sanitizeRichText(request.descriptionHtml)
  // The type goes first, so switching it cannot clear the logistics values set below
  const isOffered = form.typeOptions.value.some((type) => type.id === request.requestTypeId)
  form.requestTypeId.value = isOffered ? request.requestTypeId! : null
  const logistics = request.logistics
  if (!logistics) return
  form.venue.value = logistics.venue
  form.startAt.value = parseWallClock(logistics.startDate, logistics.startTime)
  form.endAt.value = parseWallClock(logistics.endDate, logistics.endTime)
}

/** Fills the form once, as soon as the request, the types and the default flow have all loaded. */
export function useRequestPrefill(
  form: RequestFormState,
  source: Readonly<Ref<RequestDto | null>>,
) {
  const isPrefilled = ref(false)
  const flowNotice = ref<string | null>(null)
  const isTypeUnavailable = ref(false)
  const isSettled = computed(
    () => !!source.value && !form.isLoadingTypes.value && !form.isFlowLoading.value,
  )

  watch(
    isSettled,
    (settled) => {
      const request = source.value
      if (!settled || !request || isPrefilled.value) return
      applyFields(form, request)
      isTypeUnavailable.value = !form.typesLoadError.value && form.requestTypeId.value === null
      const firstStage = form.stages.value[0]
      // Without a President the flow cannot be shown, and the flow error explains why
      if (firstStage) {
        const flow = toEditStages(firstStage, request)
        form.stages.value = flow.stages
        flowNotice.value = flow.notice
      }
      isPrefilled.value = true
    },
    { immediate: true },
  )

  const typeWarning = computed(() =>
    isTypeUnavailable.value && form.requestTypeId.value === null ? TYPE_UNAVAILABLE_WARNING : null,
  )

  return { isPrefilled, flowNotice, typeWarning }
}
