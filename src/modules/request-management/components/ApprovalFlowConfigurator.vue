<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import type {
  CreateStagePayload,
  ApproverUser,
} from '@/modules/request-management/types/request.types'
import { requestService } from '@/modules/request-management/services/requestService'
import { AppAlert, AppButton } from '@/shared/components'
import { getRoleLabel } from '@/modules/request-management/utils/roleLabel'
import ApprovalFlowStageRow from './ApprovalFlowStageRow.vue'

const props = withDefaults(
  defineProps<{
    modelValue?: CreateStagePayload[]
    readOnly?: boolean
    /** Why the flow cannot be configured, e.g. no active Committee President. */
    flowError?: string | null
    /** The request's creator, who cannot be picked as an approver. */
    requesterEmail?: string
  }>(),
  {
    modelValue: () => [],
    readOnly: false,
    flowError: null,
    requesterEmail: '',
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: CreateStagePayload[]): void
  (e: 'validationError', message: string | null): void
}>()

const availableApprovers = ref<ApproverUser[]>([])
const searchLoading = ref(false)
const duplicateError = ref<string | null>(null)
const draggedIndex = ref<number | null>(null)
// Where the dragged stage would land: before or after the row under the pointer
const dropTarget = ref<{ index: number; edge: 'before' | 'after' } | null>(null)

const stages = ref<CreateStagePayload[]>(JSON.parse(JSON.stringify(props.modelValue)))

watch(
  () => props.modelValue,
  (newVal) => {
    if (newVal && JSON.stringify(newVal) !== JSON.stringify(stages.value)) {
      stages.value = JSON.parse(JSON.stringify(newVal))
    }
  },
  { deep: true },
)

const SEARCH_DEBOUNCE_MS = 300
let searchTimer: ReturnType<typeof setTimeout> | undefined
let latestSearch = 0

const fetchApprovers = async (q?: string): Promise<void> => {
  const call = ++latestSearch
  searchLoading.value = true
  try {
    const approvers = await requestService.searchApprovers(q)
    if (call === latestSearch) availableApprovers.value = approvers
  } catch (err) {
    console.error('Failed to search approvers', err)
  } finally {
    if (call === latestSearch) searchLoading.value = false
  }
}

const onSearchApprovers = (query: string): void => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    void fetchApprovers(query)
  }, SEARCH_DEBOUNCE_MS)
}

onMounted(() => {
  void fetchApprovers()
})

onBeforeUnmount(() => clearTimeout(searchTimer))

const isRequester = ({ email }: ApproverUser): boolean =>
  !!props.requesterEmail && email.toLowerCase() === props.requesterEmail.toLowerCase()

/** Each row's options: approvers other than the requester, not assigned to any other stage */
const stageOptions = computed((): ApproverUser[][] =>
  stages.value.map((_, index) => {
    const takenIds = new Set(
      stages.value.filter((_s, idx) => idx !== index).map((s) => s.approverUserId),
    )
    return availableApprovers.value.filter((u) => !takenIds.has(u.userId) && !isRequester(u))
  }),
)

const stageTitleFor = (user: ApproverUser): string =>
  getRoleLabel(user.roles) || user.department || user.name

const updateSequenceNumbers = (): void => {
  stages.value.forEach((s, idx) => {
    s.sequence = idx + 1
  })
  emit('update:modelValue', [...stages.value])
}

const addStage = (selectedUser?: ApproverUser | MouseEvent): void => {
  duplicateError.value = null
  emit('validationError', null)
  const user = selectedUser && 'email' in selectedUser ? selectedUser : undefined

  if (user) {
    const isDup = stages.value.some((s) => s.approverUserId === user.userId)
    if (isDup) {
      duplicateError.value = 'This approver is already included in the approval flow'
      emit('validationError', duplicateError.value)
      return
    }
  }

  const nextSeq = stages.value.length + 1
  stages.value.push({
    sequence: nextSeq,
    title: user ? stageTitleFor(user) : `Stage ${nextSeq}`,
    approverUserId: user ? user.userId : null,
    approverName: user ? user.name : '',
    approverEmail: user ? user.email : '',
  })
  updateSequenceNumbers()
}

const removeStage = (index: number): void => {
  if (index === 0) return
  duplicateError.value = null
  emit('validationError', null)
  stages.value.splice(index, 1)
  updateSequenceNumbers()
}

const reorderStages = (fromIndex: number, toIndex: number): void => {
  if (fromIndex <= 0 || toIndex <= 0 || fromIndex === toIndex) return
  if (fromIndex >= stages.value.length || toIndex >= stages.value.length) return
  const [movedItem] = stages.value.splice(fromIndex, 1)
  stages.value.splice(toIndex, 0, movedItem)
  updateSequenceNumbers()
}

const onDragStart = (e: DragEvent, index: number): void => {
  if (index === 0 || props.readOnly) {
    e.preventDefault()
    return
  }
  draggedIndex.value = index
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', String(index))
  }
}

const onDragOver = (e: DragEvent, index: number): void => {
  // Stage 1 is locked: not a drop target, so no drop line appears above or on it
  if (index === 0 || draggedIndex.value === null || draggedIndex.value === 0) return
  e.preventDefault()
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'
  const row = (e.currentTarget as HTMLElement | null)?.getBoundingClientRect()
  const edge = row && e.clientY > row.top + row.height / 2 ? 'after' : 'before'
  dropTarget.value = { index, edge }
}

const onDragLeave = (_e: DragEvent, index: number): void => {
  if (dropTarget.value?.index === index) dropTarget.value = null
}

/** The final index for the dragged stage, from the drop line's position */
const dropIndex = (from: number, target: { index: number; edge: 'before' | 'after' }): number => {
  const insertAt = target.edge === 'after' ? target.index + 1 : target.index
  return Math.max(1, from < insertAt ? insertAt - 1 : insertAt)
}

const onDrop = (e: DragEvent, targetIndex: number): void => {
  e.preventDefault()
  const from = draggedIndex.value
  const target = dropTarget.value ?? { index: targetIndex, edge: 'before' as const }
  if (targetIndex > 0 && from !== null && from > 0) {
    reorderStages(from, Math.min(dropIndex(from, target), stages.value.length - 1))
  }
  onDragEnd()
}

const onDragEnd = (): void => {
  draggedIndex.value = null
  dropTarget.value = null
}

const onSelectApprover = (index: number, user: ApproverUser | null): void => {
  duplicateError.value = null
  emit('validationError', null)
  if (!user) return

  const isDup = stages.value.some((s, idx) => idx !== index && s.approverUserId === user.userId)
  if (isDup) {
    duplicateError.value = 'This approver is already included in the approval flow'
    emit('validationError', duplicateError.value)
    return
  }

  stages.value[index].approverUserId = user.userId
  stages.value[index].approverName = user.name
  stages.value[index].approverEmail = user.email
  if (!stages.value[index].title || stages.value[index].title.startsWith('Stage ')) {
    stages.value[index].title = stageTitleFor(user)
  }
  emit('update:modelValue', [...stages.value])
}

defineExpose({
  stages,
  availableApprovers,
  addStage,
  removeStage,
  reorderStages,
  onSelectApprover,
  onSearchApprovers,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
})
</script>

<template>
  <div class="approval-flow-configurator flex flex-col gap-shr-md">
    <div class="flex items-center justify-between">
      <div>
        <h4 class="font-poppins text-role-card-title text-neutral-text font-semibold">
          Approval Flow Configuration
        </h4>
        <p class="font-poppins text-role-caption text-neutral-text-muted">
          Stage 1 is permanently pinned to the Committee President. Configure sequential approvers
          below.
        </p>
      </div>
      <AppButton
        v-if="!readOnly"
        data-testid="add-stage-btn"
        label="Add Stage"
        icon="pi pi-plus"
        variant="secondary"
        size="small"
        @click="addStage()"
      />
    </div>

    <!-- No active Committee President: the flow cannot start -->
    <AppAlert v-if="flowError" tone="error" :message="flowError" data-testid="flow-load-error" />

    <!-- Duplicate approver validation alert -->
    <AppAlert
      v-if="duplicateError"
      tone="error"
      :message="duplicateError"
      data-testid="duplicate-approver-error"
    />

    <p
      v-if="!readOnly && stages.length > 1"
      class="flex items-center gap-shr-xs font-poppins text-role-caption text-neutral-text-muted"
      data-testid="reorder-hint"
    >
      <i class="pi pi-arrows-v text-shr-xs" aria-hidden="true"></i>
      Drag a stage to change its order
    </p>

    <div class="flex flex-col gap-shr-sm">
      <ApprovalFlowStageRow
        v-for="(stage, index) in stages"
        :key="stage.sequence"
        :stage="stage"
        :index="index"
        :read-only="readOnly"
        :available-approvers="stageOptions[index]"
        :is-dragged="draggedIndex === index"
        :drop-edge="dropTarget?.index === index ? dropTarget.edge : null"
        @select-approver="(user) => onSelectApprover(index, user)"
        @search-approvers="onSearchApprovers"
        @remove-stage="removeStage(index)"
        @dragstart="onDragStart($event, index)"
        @dragover="onDragOver($event, index)"
        @dragleave="onDragLeave($event, index)"
        @drop="onDrop($event, index)"
        @dragend="onDragEnd"
      />
    </div>
  </div>
</template>
