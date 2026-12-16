import { computed, ref, watch } from 'vue'
import type { RequestType } from '@/modules/request-types/types/requestType.types'
import type { CreateRequestDto } from '@/modules/request-management/types/request.types'
import type { LogisticsRules } from '@/modules/request-management/utils/validateLogistics'
import { useRequestLogistics } from './useRequestLogistics'
import { useRequestTypeOptions } from './useRequestTypeOptions'

/** The mandatory request type, together with the logistics the chosen type calls for. */
export function useRequestTypeSelection(rules?: LogisticsRules) {
  const options = useRequestTypeOptions()
  const requestTypeId = ref<RequestType['id'] | null>(null)
  const requestTypeError = ref('')
  const selectedType = computed(() =>
    options.typeOptions.value.find((type) => type.id === requestTypeId.value),
  )
  const logistics = useRequestLogistics(selectedType, rules)

  watch(requestTypeId, () => (requestTypeError.value = ''))

  const validateType = (): boolean => {
    requestTypeError.value = selectedType.value ? '' : 'Request type is required'
    // Runs even without a type, so stale logistics errors are always refreshed
    const isLogisticsValid = logistics.validateLogisticsFields()
    return !requestTypeError.value && isLogisticsValid
  }

  /** The type and logistics part of the request; call only after validation has passed. */
  const toTypeDto = (): Pick<CreateRequestDto, 'requestTypeId' | 'logistics'> => {
    const dto = logistics.toLogisticsDto()
    return { requestTypeId: Number(requestTypeId.value), ...(dto && { logistics: dto }) }
  }

  return { ...options, ...logistics, requestTypeId, requestTypeError, validateType, toTypeDto }
}
