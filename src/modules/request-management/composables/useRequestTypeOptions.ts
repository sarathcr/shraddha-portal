import { computed, onMounted, ref } from 'vue'
import { requestTypeService } from '@/modules/request-types/services/requestTypeService'
import type { RequestType } from '@/modules/request-types/types/requestType.types'

const PAGE_SIZE = 100
export const REQUEST_TYPES_LOAD_ERROR = 'Unable to load request types. Please try again.'

/** Reads every page, so a backend cap on the page size cannot silently truncate the options. */
export async function fetchAllRequestTypes(): Promise<RequestType[]> {
  const all: RequestType[] = []
  for (let pageNumber = 1; ; pageNumber++) {
    const page = await requestTypeService.list(
      { pageNumber, pageSize: PAGE_SIZE },
      REQUEST_TYPES_LOAD_ERROR,
    )
    all.push(...page.items)
    if (!page.items.length || all.length >= page.totalRecords) return all
  }
}

/** The active request types a requester can choose from, in backend order. */
export function useRequestTypeOptions() {
  const typeOptions = ref<RequestType[]>([])
  const isLoadingTypes = ref(true)
  const typesLoadError = ref<string | null>(null)

  const loadTypes = async (): Promise<void> => {
    try {
      const types = await fetchAllRequestTypes()
      typeOptions.value = types.filter((type) => type.isActive)
    } catch (err) {
      console.error('Failed to load request types', err)
      typesLoadError.value = err instanceof Error ? err.message : REQUEST_TYPES_LOAD_ERROR
    } finally {
      isLoadingTypes.value = false
    }
  }

  onMounted(() => {
    void loadTypes()
  })

  return {
    typeOptions,
    isLoadingTypes,
    typesLoadError,
    hasNoActiveTypes: computed(
      () => !isLoadingTypes.value && !typesLoadError.value && !typeOptions.value.length,
    ),
    areTypesReady: computed(() => typeOptions.value.length > 0),
  }
}
