import { computed, ref, watch, type Ref } from 'vue'
import { useAuthStore } from '@/core/auth/authStore'
import type {
  CreateRequestDto,
  CreateStagePayload,
} from '@/modules/request-management/types/request.types'
import { isRichTextEmpty } from '@/modules/request-management/utils/richText'
import type { LogisticsRules } from '@/modules/request-management/utils/validateLogistics'
import { useDefaultFlowStages } from './useDefaultFlowStages'
import { useRequestTypeSelection } from './useRequestTypeSelection'

const UNASSIGNED_STAGE_ERROR = 'Please assign an approver to every stage in the approval flow'

function useRequestFields(stages: Ref<CreateStagePayload[]>) {
  const title = ref('')
  const descriptionHtml = ref('')
  const titleError = ref('')
  const descriptionError = ref('')
  const flowError = ref<string | null>(null)
  const unassignedStageError = ref<string | null>(null)

  watch(stages, () => {
    unassignedStageError.value = null
  })

  const validateFields = (): boolean => {
    titleError.value = title.value?.trim() ? '' : 'Request title is required'
    descriptionError.value = isRichTextEmpty(descriptionHtml.value)
      ? 'Request description is required'
      : ''
    const hasUnassigned = stages.value.some((s) => s.approverUserId === null)
    unassignedStageError.value = hasUnassigned ? UNASSIGNED_STAGE_ERROR : null
    return !(titleError.value || descriptionError.value || flowError.value || hasUnassigned)
  }

  return {
    title,
    descriptionHtml,
    titleError,
    descriptionError,
    flowError,
    unassignedStageError,
    validateFields,
  }
}

/** State and validation of the request form, shared by the New and Edit Request screens. */
export function useRequestForm(rules?: LogisticsRules) {
  const flow = useDefaultFlowStages()
  const fields = useRequestFields(flow.stages)
  const type = useRequestTypeSelection(rules)
  // The signed-in user on a new request; editing replaces it with the request's creator
  const requesterEmail = ref(useAuthStore().user?.email ?? '')
  const isReady = computed(() => flow.isFlowReady.value && type.areTypesReady.value)

  const validate = (): boolean => {
    // Both run on every submit, so all errors appear together
    const areFieldsValid = fields.validateFields()
    return type.validateType() && areFieldsValid
  }

  /** The request to send; call only after validation has passed. */
  const toDto = (): CreateRequestDto => ({
    title: fields.title.value.trim(),
    descriptionHtml: fields.descriptionHtml.value,
    stages: flow.stages.value,
    ...type.toTypeDto(),
  })

  return { ...flow, ...fields, ...type, requesterEmail, isReady, validate, toDto }
}

export type RequestFormState = ReturnType<typeof useRequestForm>
