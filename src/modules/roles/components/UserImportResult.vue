<script setup lang="ts">
import type { UserCsvRowValidationError, UserCsvUploadResponse } from '../types/userCsvUpload.types'

defineProps<{
  success: UserCsvUploadResponse | null
  validationErrors: UserCsvRowValidationError[]
  failure: string | null
}>()
</script>

<template>
  <section
    v-if="success"
    class="rounded-shr-12 border border-semantic-success bg-semantic-success/8 p-shr-lg sm:p-shr-xl"
    role="status"
    aria-live="polite"
  >
    <h2 class="text-role-card-title font-semibold text-neutral-text">
      {{ success.message }}
    </h2>
    <p class="mt-shr-xs text-role-label font-medium text-neutral-text-secondary">
      {{ success.successCount }} imported · {{ success.failureCount }} failed
    </p>
  </section>
  <section
    v-if="validationErrors.length"
    class="rounded-shr-12 border border-semantic-error bg-semantic-error/8 p-shr-lg sm:p-shr-xl"
    role="alert"
    aria-live="assertive"
  >
    <h2 class="text-role-card-title font-semibold text-semantic-error">
      CSV validation failed. No rows were imported.
    </h2>
    <ul
      class="mt-shr-md max-h-48 list-disc space-y-shr-sm overflow-y-auto pl-shr-xl text-role-body text-semantic-error"
    >
      <li v-for="(error, index) in validationErrors" :key="`${error.row}-${index}`">
        Row {{ error.row }}, {{ error.column }} ({{ error.value }}):
        {{ error.reason }}
      </li>
    </ul>
  </section>
  <p
    v-if="failure"
    class="rounded-shr-4 border border-semantic-error bg-semantic-error/8 p-shr-md text-role-body text-semantic-error"
    role="alert"
  >
    {{ failure }}
  </p>
</template>
