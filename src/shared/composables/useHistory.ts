import { ref, type Ref } from 'vue'
import type { EntityType, HistoryEntry, HistorySubject } from '@/shared/types/history.types'
import { getHistoryByEntity } from '@/shared/services/historyService'

interface UseHistoryReturn {
  historyDrawerVisible: Ref<boolean>
  historyData: Ref<HistoryEntry[]>
  currentEntity: Ref<EntityType>
  loading: Ref<boolean>
  error: Ref<string | null>
  historySubject: Ref<HistorySubject | null>
  loadHistory: (entity: EntityType, id?: string | number, subject?: HistorySubject) => Promise<void>
}

export function useHistory(): UseHistoryReturn {
  const historyDrawerVisible = ref(false)
  const historyData = ref<HistoryEntry[]>([])
  const currentEntity = ref<EntityType>('user')
  const loading = ref(false)
  const error = ref<string | null>(null)
  const historySubject = ref<HistorySubject | null>(null)
  let latestRequest = 0

  const loadHistory = async (
    entity: EntityType,
    id?: string | number,
    subject?: HistorySubject,
  ): Promise<void> => {
    const request = ++latestRequest
    currentEntity.value = entity
    historySubject.value = subject ?? null
    historyData.value = []
    error.value = null
    loading.value = true
    historyDrawerVisible.value = true
    try {
      const data = await getHistoryByEntity(entity, id)
      if (request === latestRequest) historyData.value = data
    } catch {
      if (request === latestRequest) error.value = 'Unable to load history. Please try again.'
    } finally {
      if (request === latestRequest) loading.value = false
    }
  }

  return {
    historyDrawerVisible,
    historyData,
    currentEntity,
    loading,
    error,
    historySubject,
    loadHistory,
  }
}
