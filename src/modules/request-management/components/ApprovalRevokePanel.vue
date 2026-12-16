<script setup lang="ts">
import { computed, ref } from 'vue'
import { ActionMenu, SectionCard } from '@/shared/components'
import RevokeApprovalDialog from './RevokeApprovalDialog.vue'
import type { RequestDto, ApprovalStageDto } from '@/modules/request-management/types/request.types'

const props = defineProps<{
  request: RequestDto
  lastApprovedStage: ApprovalStageDto | null
  isSubmitting: boolean
  canRevoke: boolean
}>()

const emit = defineEmits<{
  (e: 'revoke', reason: string): void
}>()

const revokeDialogOpen = ref(false)

const menuItems = computed(() => {
  if (!props.canRevoke || !props.lastApprovedStage) return []
  return [
    {
      label: 'Revoke Approval',
      icon: 'pi pi-undo',
      disabled: props.isSubmitting,
      command: () => {
        revokeDialogOpen.value = true
      },
    },
  ]
})
</script>

<template>
  <SectionCard data-testid="workflow-concluded-card" title="Workflow Concluded">
    <template v-if="menuItems.length" #actions>
      <ActionMenu :items="menuItems" title="More workflow actions" data-testid="revoke-menu" />
    </template>

    <p class="text-role-label text-neutral-text">
      <template v-if="request.status === 'Pending'">
        You approved this request, but the next stage has not acted yet. You may revoke your
        approval if revisions are required.
      </template>
      <template v-else>This request has been {{ request.status.toLowerCase() }}.</template>
      <template v-if="request.status === 'Approved'">
        All stages completed. The last approver may revoke approval if revisions are required.
      </template>
      <template v-else> No further actions can be taken. </template>
    </p>

    <RevokeApprovalDialog
      v-if="canRevoke && lastApprovedStage"
      v-model:visible="revokeDialogOpen"
      :stage="lastApprovedStage"
      :is-submitting="isSubmitting"
      @send="emit('revoke', $event)"
    />
  </SectionCard>
</template>
