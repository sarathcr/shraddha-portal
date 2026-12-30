<script setup lang="ts">
import FloatLabel from 'primevue/floatlabel'
import Select from 'primevue/select'
import MultiSelect from 'primevue/multiselect'
import Chip from 'primevue/chip'
import InputText from 'primevue/inputtext'
import ToggleSwitch from 'primevue/toggleswitch'
import DatePicker from 'primevue/datepicker'
import type { Committee } from '@/modules/committee/types/committee.types'
import type { CommitteePeriod } from '../schemas/committeeSchema'
import CommitteeMemberSkelton from '@/shared/components/skeletons/CommiteeMemberSkelton.vue'
import CommiteeExecutiveSkelton from '@/shared/components/skeletons/CommiteeExecutiveSkelton.vue'
import FormGrid from '@/shared/components/FormGrid.vue'
import { useCommitteeFormData } from '../composables/useCommitteeFormData'

const emit = defineEmits<{
  (e: 'submit', payload: Committee): void
  (e: 'cancel'): void
}>()

const props = defineProps<{
  coremembers: { label: string; value: string }[]
  executivemembers: { label: string; value: string }[]
  committee?: Committee | null
  hasActiveCommittee?: boolean
  otherPeriods?: CommitteePeriod[]
}>()

const {
  committeeYear,
  coreMembersError,
  endDate,
  endDateError,
  endDateTouched,
  executiveMembersError,
  executiveRole,
  getAvailableUsers,
  isActive,
  isEditMode,
  isLoadingCoremembers,
  isLoadingExecutiveMemebers,
  isSubmitted,
  onStartDateInput,
  roleError,
  roleLabel,
  roleOptions,
  roleUserErrors,
  selectedCoreMembers,
  selectedCoreRoleIds,
  selectedExecutiveMember,
  showEndDateError,
  showStartDateError,
  startDate,
  startDateError,
  onSubmit,
  isSubmitting,
} = useCommitteeFormData(props, emit)
defineExpose({ onSubmit, isSubmitting })
</script>

<template>
  <form @submit.prevent="onSubmit" class="commiteeForm flex flex-col gap-shr-2xl pt-2">
    <section aria-labelledby="committee-details-heading" class="flex flex-col gap-shr-md">
      <h3
        id="committee-details-heading"
        class="border-b border-neutral-divider pb-shr-sm font-poppins text-role-label font-semibold text-neutral-text"
      >
        Committee Details
      </h3>
      <FormGrid>
        <div>
          <FloatLabel variant="on" class="w-full">
            <DatePicker
              v-model="startDate"
              @update:modelValue="onStartDateInput"
              showIcon
              inputId="startDate"
              dateFormat="dd-mm-yy"
              :inputClass="{ '!border-red-500': showStartDateError }"
              class="w-full"
              :disabled="isEditMode && !isActive"
            />
            <label for="startDate">Start Date <span class="text-semantic-error">*</span></label>
          </FloatLabel>
          <small v-if="showStartDateError" class="font-poppins text-role-caption text-red-500">{{
            startDateError
          }}</small>
        </div>

        <div>
          <FloatLabel variant="on" class="w-full">
            <DatePicker
              v-model="endDate"
              @update:modelValue="endDateTouched = true"
              showIcon
              inputId="endDate"
              dateFormat="dd-mm-yy"
              :inputClass="{ '!border-red-500': showEndDateError }"
              class="w-full"
              :disabled="isEditMode && !isActive"
            />
            <label for="endDate">End Date <span class="text-semantic-error">*</span></label>
          </FloatLabel>
          <small v-if="showEndDateError" class="font-poppins text-role-caption text-red-500">{{
            endDateError
          }}</small>
        </div>

        <div class="col-span-full">
          <FloatLabel variant="on">
            <InputText id="year" :modelValue="committeeYear" class="w-full" disabled />
            <label for="year">Committee Year</label>
          </FloatLabel>
        </div>

        <div class="col-span-full flex items-center gap-shr-md">
          <ToggleSwitch v-model="isActive" inputId="committee-status" />
          <label
            for="committee-status"
            class="font-poppins text-role-label font-medium text-neutral-text"
            >Status</label
          >
        </div>
      </FormGrid>
    </section>

    <section aria-labelledby="core-members-heading" class="flex flex-col gap-shr-md">
      <div>
        <h3
          id="core-members-heading"
          class="font-poppins text-role-label font-semibold text-neutral-text"
        >
          Core Members
        </h3>
        <p
          class="border-b border-neutral-divider pb-shr-sm mb-shr-md flex items-center gap-shr-sm font-poppins text-role-caption text-neutral-text-muted"
        >
          President, Secretary and Treasurer are required.
        </p>
      </div>

      <div v-if="isLoadingCoremembers">
        <CommitteeMemberSkelton :key="'core-skel'" />
      </div>
      <div v-else>
        <FloatLabel variant="on" class="w-full">
          <MultiSelect
            v-model="selectedCoreRoleIds"
            inputId="core-roles"
            :options="roleOptions"
            optionLabel="label"
            optionValue="value"
            optionDisabled="disabled"
            filter
            class="w-full"
            display="chip"
            :maxSelectedLabels="4"
            selectedItemsLabel="{0} roles selected"
          >
            <!-- President, Secretary and Treasurer are mandatory: their chips have no remove button -->
            <template #chip="{ value, removeCallback }">
              <Chip
                :label="roleLabel(value)"
                :removable="!roleOptions.find((r) => r.value === value)?.disabled"
                :data-testid="`core-role-chip-${value}`"
                class="mr-1"
                @remove="removeCallback($event, value)"
              />
            </template>
          </MultiSelect>
          <label for="core-roles"
            >Core Member Roles <span class="text-semantic-error">*</span></label
          >
        </FloatLabel>
        <FormGrid v-if="selectedCoreRoleIds.length" class="mt-shr-md">
          <div v-for="roleId in selectedCoreRoleIds" :key="roleId">
            <FloatLabel variant="on" class="w-full">
              <Select
                filter
                :inputId="`core-role-${roleId}`"
                v-model="selectedCoreMembers[roleId]"
                :options="getAvailableUsers(roleId)"
                optionLabel="label"
                optionValue="value"
                class="w-full"
              />
              <label :for="`core-role-${roleId}`"
                >{{ roleLabel(roleId) }} <span class="text-semantic-error">*</span></label
              >
            </FloatLabel>
            <small
              v-if="isSubmitted && roleUserErrors[roleId] && !selectedCoreMembers[roleId]"
              class="font-poppins text-role-caption text-red-500"
              >{{ roleUserErrors[roleId] }}</small
            >
          </div>
        </FormGrid>
        <small
          v-if="isSubmitted && coreMembersError && selectedCoreRoleIds.length < 3"
          class="font-poppins text-role-caption text-red-500"
          >{{ coreMembersError }}</small
        >
      </div>
    </section>

    <section aria-labelledby="executive-members-heading" class="flex flex-col gap-shr-md">
      <h3
        id="executive-members-heading"
        class="border-b border-neutral-divider pb-shr-sm font-poppins text-role-label font-semibold text-neutral-text"
      >
        Executive Members
      </h3>
      <div v-if="isLoadingExecutiveMemebers">
        <CommiteeExecutiveSkelton :key="'exec-skel'" />
      </div>
      <div v-else>
        <FloatLabel v-if="executiveRole" variant="on" class="w-full">
          <MultiSelect
            v-model="selectedExecutiveMember"
            inputId="executive-members"
            :options="getAvailableUsers()"
            optionLabel="label"
            optionValue="value"
            filter
            class="w-full"
            display="chip"
            :maxSelectedLabels="3"
            selectedItemsLabel="{0} users selected"
          />
          <label for="executive-members"
            >{{ executiveRole.name }} <span class="text-semantic-error">*</span></label
          >
        </FloatLabel>
        <small v-if="roleError" class="font-poppins text-role-caption text-red-500">{{
          roleError
        }}</small>
        <small
          v-if="isSubmitted && executiveMembersError"
          class="font-poppins text-role-caption text-red-500"
          >{{ executiveMembersError }}</small
        >
      </div>
    </section>
  </form>
</template>
