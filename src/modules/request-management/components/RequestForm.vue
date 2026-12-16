<script setup lang="ts">
import { reactive } from 'vue'
import {
  AppAlert,
  AppFloatLabel,
  AppInputText,
  AppSelect,
  FormGrid,
  RichTextEditor,
  SectionCard,
} from '@/shared/components'
import ApprovalFlowConfigurator from '@/modules/request-management/components/ApprovalFlowConfigurator.vue'
import RequestLogisticsFields from '@/modules/request-management/components/RequestLogisticsFields.vue'
import type { RequestFormState } from '@/modules/request-management/composables/useRequestForm'

/** The request fields and approval flow. The screen supplies the buttons in the `actions` slot. */
const props = defineProps<{
  form: RequestFormState
  disabled?: boolean
  /** Shown under the request type, e.g. when the stored type is no longer offered */
  typeWarning?: string | null
  /** Explains a change the screen made to the approval flow */
  flowNotice?: string | null
}>()

// Unwraps the composable's refs, so the fields bind to them directly
const model = reactive(props.form)
</script>

<template>
  <!-- Main form card -->
  <SectionCard>
    <!-- Title, type and logistics, in the shared form field pattern -->
    <FormGrid>
      <div class="flex min-w-0 flex-col gap-shr-xs">
        <AppFloatLabel variant="on">
          <AppInputText
            id="request-title-input"
            v-model="model.title"
            data-testid="request-title-input"
            type="text"
            class="w-full"
            :invalid="!!model.titleError"
            :disabled="disabled"
            @input="model.titleError = ''"
          />
          <label for="request-title-input">
            Request Title <span class="text-semantic-error">*</span>
          </label>
        </AppFloatLabel>
        <small
          v-if="model.titleError"
          data-testid="title-error"
          class="font-poppins text-role-caption text-semantic-error"
          role="alert"
        >
          {{ model.titleError }}
        </small>
      </div>

      <div class="flex min-w-0 flex-col gap-shr-xs">
        <AppFloatLabel variant="on">
          <AppSelect
            v-model="model.requestTypeId"
            label-id="request-type-select"
            data-testid="request-type-select"
            :options="model.typeOptions"
            option-label="name"
            option-value="id"
            class="w-full"
            :loading="model.isLoadingTypes"
            :invalid="!!model.requestTypeError"
            :disabled="disabled || !model.typeOptions.length"
          />
          <label for="request-type-select" class="font-poppins text-role-label">
            Request Type <span class="text-semantic-error">*</span>
          </label>
        </AppFloatLabel>
        <small
          v-if="model.requestTypeError"
          data-testid="request-type-error"
          class="font-poppins text-role-caption text-semantic-error"
          role="alert"
        >
          {{ model.requestTypeError }}
        </small>
        <AppAlert
          v-if="model.typesLoadError"
          tone="error"
          :message="model.typesLoadError"
          data-testid="request-types-load-error"
        />
        <AppAlert
          v-if="model.hasNoActiveTypes"
          tone="warning"
          message="No active request types are available. Please contact your administrator."
          data-testid="request-types-empty"
        />
        <AppAlert
          v-if="typeWarning"
          tone="warning"
          :message="typeWarning"
          data-testid="request-type-unavailable"
        />
      </div>

      <RequestLogisticsFields
        v-if="model.requiresLogistics"
        v-model:venue="model.venue"
        v-model:start-at="model.startAt"
        v-model:end-at="model.endAt"
        :errors="model.logisticsErrors"
        :disabled="disabled"
        :disallow-past="model.disallowPast"
        @schedule-focus="model.onScheduleFocus"
      />
    </FormGrid>

    <!-- Rich Text Description -->
    <div class="flex flex-col gap-1.5">
      <RichTextEditor
        v-model="model.descriptionHtml"
        data-testid="request-description-editor"
        label="Request Description"
        required
        image
        placeholder="Enter detailed request specifications, agenda, or background details..."
        :invalid="!!model.descriptionError"
        :error-message="model.descriptionError"
        :disabled="disabled"
        @update:model-value="model.descriptionError = ''"
      />
    </div>

    <div class="border-t border-neutral-divider my-2"></div>

    <AppAlert
      v-if="flowNotice"
      tone="info"
      :message="flowNotice"
      data-testid="flow-president-notice"
    />

    <!-- Approval Flow Configurator -->
    <ApprovalFlowConfigurator
      v-model="model.stages"
      data-testid="approval-flow-configurator"
      :read-only="disabled || !model.isFlowReady"
      :flow-error="model.flowLoadError"
      :requester-email="model.requesterEmail"
      @validation-error="model.flowError = $event"
    />

    <AppAlert
      v-if="model.unassignedStageError"
      tone="error"
      :message="model.unassignedStageError"
      data-testid="flow-validation-error"
    />

    <!-- Action Buttons Below the Form -->
    <div class="flex items-center justify-end gap-shr-sm pt-shr-md border-t border-neutral-divider">
      <slot name="actions" />
    </div>
  </SectionCard>
</template>
