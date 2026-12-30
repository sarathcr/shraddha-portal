<script setup lang="ts">
import { computed } from 'vue'
import {
  AppDialog,
  AppFloatLabel,
  AppInputText,
  AppSelect,
  DialogFooter,
} from '@/shared/components'
import type { MemberDialogMode, MemberForm } from '../composables/useFundGroupMembers'
import { NO_SELECTABLE_USERS } from '../utils/fundGroupMembership'

const props = defineProps<{
  mode: MemberDialogMode | null
  memberName?: string
  userOptions: { label: string; value: string }[]
  error: string
  saving?: boolean
}>()

const form = defineModel<MemberForm>('form', { required: true })

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'save'): void
}>()

const ROLE_OPTIONS = [
  { label: 'Member', value: 'Member' },
  { label: 'Coordinator', value: 'Coordinator' },
]

const visible = computed({
  get: () => props.mode !== null,
  set: (value: boolean) => {
    if (!value) emit('close')
  },
})

const update = (changes: Partial<MemberForm>): void => {
  form.value = { ...form.value, ...changes }
}
</script>

<template>
  <AppDialog
    v-model:visible="visible"
    modal
    :header="mode === 'edit' ? 'Edit Member' : 'Add Member'"
    :style="{ width: '32rem' }"
  >
    <div class="flex flex-col gap-shr-md pt-shr-xs">
      <AppFloatLabel v-if="mode === 'add'" variant="on" class="w-full">
        <AppSelect
          inputId="memberUser"
          class="w-full"
          :modelValue="form.userId"
          :options="userOptions"
          optionLabel="label"
          optionValue="value"
          filter
          @update:modelValue="update({ userId: String($event ?? '') })"
        />
        <label for="memberUser">Member</label>
      </AppFloatLabel>
      <p
        v-if="mode === 'add' && userOptions.length === 0"
        class="font-poppins text-role-caption text-neutral-text-muted"
        data-testid="no-selectable-users"
      >
        {{ NO_SELECTABLE_USERS }}
      </p>
      <AppFloatLabel v-if="mode === 'edit'" variant="on" class="w-full">
        <AppInputText id="memberName" :modelValue="memberName" class="w-full" readonly />
        <label for="memberName">Member</label>
      </AppFloatLabel>

      <AppFloatLabel variant="on" class="w-full">
        <AppSelect
          inputId="memberRole"
          class="w-full"
          :modelValue="form.role"
          :options="ROLE_OPTIONS"
          optionLabel="label"
          optionValue="value"
          @update:modelValue="update({ role: $event as MemberForm['role'] })"
        />
        <label for="memberRole">Role</label>
      </AppFloatLabel>

      <p v-if="error" class="text-role-label text-semantic-error" role="alert">{{ error }}</p>
    </div>
    <template #footer>
      <DialogFooter
        :saveLabel="mode === 'edit' ? 'Save Changes' : 'Save Member'"
        :saveLoading="saving"
        @cancel="emit('close')"
        @submit="emit('save')"
      />
    </template>
  </AppDialog>
</template>
