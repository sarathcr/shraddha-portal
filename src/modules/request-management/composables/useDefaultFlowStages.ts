import { computed, onMounted, ref } from 'vue'
import { requestService } from '@/modules/request-management/services/requestService'
import type { CreateStagePayload } from '@/modules/request-management/types/request.types'

const NO_PRESIDENT_ERROR =
  'An active Committee President is required to create a request. Please contact your administrator.'

/** Seeds the approval flow with Stage 1, which is only known once the API names the President. */
export function useDefaultFlowStages() {
  const stages = ref<CreateStagePayload[]>([])
  const flowLoadError = ref<string | null>(null)
  const isFlowLoading = ref(true)

  const loadDefaultFlow = async (): Promise<void> => {
    try {
      const flow = await requestService.getDefaultFlow()
      if (!flow) {
        flowLoadError.value = NO_PRESIDENT_ERROR
        return
      }
      stages.value = [
        {
          sequence: 1,
          title: flow.stageName,
          approverUserId: flow.president.userId,
          approverName: flow.president.name,
          approverEmail: flow.president.email,
        },
      ]
    } catch (err) {
      console.error('Failed to load the default approval flow', err)
      flowLoadError.value = NO_PRESIDENT_ERROR
    } finally {
      isFlowLoading.value = false
    }
  }

  onMounted(() => {
    void loadDefaultFlow()
  })

  return {
    stages,
    flowLoadError,
    isFlowLoading,
    isFlowReady: computed((): boolean => stages.value.length > 0),
  }
}
