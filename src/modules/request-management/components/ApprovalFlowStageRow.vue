<script setup lang="ts">
import type {
  CreateStagePayload,
  ApproverUser,
} from '@/modules/request-management/types/request.types'
import { computed } from 'vue'
import { getRoleLabel } from '@/modules/request-management/utils/roleLabel'
import { ActionButton, AppSelect } from '@/shared/components'

const props = defineProps<{
  stage: CreateStagePayload
  index: number
  readOnly?: boolean
  availableApprovers: ApproverUser[]
  isDragged?: boolean
  /** Shows the drop line above or below this row while another stage is dragged over it */
  dropEdge?: 'before' | 'after' | null
}>()

const isDraggable = computed((): boolean => props.index > 0 && !props.readOnly)

const emit = defineEmits<{
  (e: 'selectApprover', user: ApproverUser | null): void
  (e: 'searchApprovers', query: string): void
  (e: 'removeStage'): void
  (e: 'dragstart', event: DragEvent): void
  (e: 'dragover', event: DragEvent): void
  (e: 'dragleave', event: DragEvent): void
  (e: 'drop', event: DragEvent): void
  (e: 'dragend'): void
}>()

/**
 * A server search can replace the options with a list that no longer holds this stage's approver,
 * so the selection is rebuilt from the stage rather than looked up only in the options.
 */
const selectedApprover = computed((): ApproverUser | null => {
  const { approverUserId, approverName, approverEmail } = props.stage
  if (approverUserId === null) return null
  return (
    props.availableApprovers.find((u) => u.userId === approverUserId) ?? {
      userId: approverUserId,
      name: approverName,
      email: approverEmail,
      department: '',
    }
  )
})

const onFilterApprovers = (event: { value: string }): void => {
  emit('searchApprovers', event.value)
}

const onSelectApprover = (val: unknown): void => {
  emit('selectApprover', (val as ApproverUser) ?? null)
}
</script>

<template>
  <div
    :data-testid="`stage-row-${stage.sequence}`"
    :draggable="isDraggable"
    class="group relative flex select-none flex-col justify-between gap-shr-sm rounded-shr-12 border p-shr-md transition-all sm:flex-row sm:items-center"
    :class="[
      index === 0
        ? 'border-brand-primary/30 bg-brand-primary-light'
        : 'border-neutral-border bg-neutral-surface',
      isDraggable
        ? 'cursor-grab hover:border-brand-primary/40 hover:shadow-shr-raised active:cursor-grabbing'
        : '',
      isDragged
        ? 'border-dashed border-brand-primary bg-brand-primary-light opacity-50 shadow-none'
        : '',
    ]"
    @dragstart="emit('dragstart', $event)"
    @dragover="emit('dragover', $event)"
    @dragleave="emit('dragleave', $event)"
    @drop="emit('drop', $event)"
    @dragend="emit('dragend')"
  >
    <!-- Drop line: where the dragged stage will land -->
    <div
      v-if="dropEdge"
      class="pointer-events-none absolute inset-x-0 h-0.5 rounded-shr-pill bg-brand-primary"
      :class="dropEdge === 'before' ? '-top-1.5' : '-bottom-1.5'"
      :data-testid="`drop-line-${stage.sequence}`"
      :data-edge="dropEdge"
      aria-hidden="true"
    ></div>

    <div class="flex items-center gap-shr-md">
      <!-- Number marker: a lock on Stage 1, a grip on hover for draggable stages -->
      <div
        class="flex size-8 shrink-0 items-center justify-center rounded-full font-poppins text-role-label font-bold"
        :class="[
          index === 0
            ? 'bg-brand-primary text-neutral-on-fill'
            : 'border border-neutral-border bg-neutral-background text-neutral-text-secondary',
          isDraggable ? 'group-hover:border-brand-primary/40 group-hover:text-brand-primary' : '',
        ]"
        :data-testid="`stage-marker-${stage.sequence}`"
      >
        <template v-if="index === 0">
          <i class="pi pi-lock text-shr-xs" aria-hidden="true" data-testid="stage-lock"></i>
          <span class="sr-only">Stage 1, locked</span>
        </template>
        <template v-else>
          <span :class="isDraggable ? 'group-hover:hidden' : ''">{{ stage.sequence }}</span>
          <!-- Toggled on a span: PrimeIcons' unlayered display rule would override it on the icon -->
          <span v-if="isDraggable" class="hidden group-hover:inline" data-testid="stage-grip">
            <i class="pi pi-arrows-v text-shr-xs" aria-hidden="true"></i>
          </span>
        </template>
      </div>

      <div class="flex flex-col gap-1 min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="font-poppins text-role-body font-semibold text-neutral-text truncate">
            {{ stage.approverName || 'Select Approver' }}
          </span>
        </div>
        <div
          class="flex items-center gap-2 font-poppins text-role-caption text-neutral-text-muted truncate"
        >
          <span class="font-medium text-neutral-text-secondary">{{
            stage.title || `Stage ${stage.sequence}`
          }}</span>
          <span v-if="stage.approverEmail">&bull; {{ stage.approverEmail }}</span>
        </div>
      </div>
    </div>

    <div class="flex items-center gap-shr-sm self-end sm:self-center">
      <!-- Approver selector for stages 2+ -->
      <div v-if="index > 0 && !readOnly" class="w-64 max-w-full">
        <AppSelect
          :model-value="selectedApprover"
          :options="availableApprovers"
          option-label="name"
          placeholder="Assign Approver Email"
          filter
          filter-placeholder="Search by name or email..."
          :filter-fields="['name', 'email', 'department', 'roles.0.roleName']"
          data-key="userId"
          size="normal"
          class="w-full"
          :data-testid="`approver-select-${stage.sequence}`"
          @update:model-value="onSelectApprover"
          @filter="onFilterApprovers"
        >
          <template #value="slotProps">
            <span v-if="(slotProps as any).value" class="truncate font-poppins">
              {{ (slotProps as any).value.name }} ({{ (slotProps as any).value.email }})
            </span>
            <span v-else class="font-poppins text-neutral-text-muted"> Select approver... </span>
          </template>
          <template #option="slotProps">
            <div v-if="(slotProps as any).option" class="flex flex-col py-1 font-poppins">
              <span class="text-role-label font-semibold text-neutral-text">{{
                (slotProps as any).option.name
              }}</span>
              <span class="text-role-caption text-neutral-text-muted"
                >{{ (slotProps as any).option.email }} &bull;
                {{ getRoleLabel((slotProps as any).option.roles) }}</span
              >
            </div>
          </template>
        </AppSelect>
      </div>

      <!-- Remove control for stages 2+; the whole row is the drag source -->
      <ActionButton
        v-if="isDraggable"
        icon="pi pi-trash"
        variant="danger"
        :title="`Remove Stage ${stage.sequence}`"
        :data-testid="`remove-stage-${stage.sequence}`"
        @click="emit('removeStage')"
      />
    </div>
  </div>
</template>
