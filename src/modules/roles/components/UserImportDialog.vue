<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { AppButton, AppDialog, DialogFooter } from '@/shared/components'
import type { OptionItem } from '@/modules/roles/types/user.types'
import { REQUIRED_USER_IMPORT_HEADERS } from '../utils/userImport'
import { useUserCsvImport } from '../composables/useUserCsvImport'
import UserImportPreview from './UserImportPreview.vue'
import UserImportResult from './UserImportResult.vue'

const props = defineProps<{
  visible: boolean
  teams: OptionItem[]
  teamsLoading?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'imported'): void
}>()

const {
  importFileError,
  importRows,
  selectedImportFile,
  importSuccess,
  importValidationErrors,
  importFailure,
  isPreparingImport,
  isSubmittingImport,
  resetImport,
  handleCsvFileChange,
  submitImport,
} = useUserCsvImport()

const csvInput = ref<HTMLInputElement | null>(null)
const templateDownloadLink = ref<HTMLAnchorElement | null>(null)
const templateCsvContents = `${REQUIRED_USER_IMPORT_HEADERS.join(',')}\r\ntest,test@shraddha.com,IN2376,14/06/1991,frontend,Intern,Active\r\n`
const importTemplateHref = `data:text/csv;charset=utf-8,${encodeURIComponent(templateCsvContents)}`

const formatFileSize = (bytes: number): string =>
  bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`
const downloadTemplate = (): void => {
  templateDownloadLink.value?.click()
}

watch(
  () => props.visible,
  (isVisible) => {
    if (isVisible) resetImport()
  },
)

// Teams load while the dialog opens, so only warn once loading has finished
const fileError = computed(
  (): string | null =>
    importFileError.value ??
    (!props.teamsLoading && !props.teams.length ? 'Team choices could not be loaded.' : null),
)

const closeImportDialog = (): void => {
  if (isSubmittingImport.value) return
  emit('update:visible', false)
  resetImport()
}

const onSubmit = async (): Promise<void> => {
  if (await submitImport()) emit('imported')
}
</script>

<template>
  <AppDialog
    :draggable="false"
    :visible="visible"
    header="Import users from CSV"
    :style="{ width: 'min(68rem, calc(100vw - 2rem))' }"
    :breakpoints="{ '640px': 'calc(100vw - 2rem)' }"
    :contentStyle="{ maxHeight: 'min(72vh, 48rem)', overflowY: 'auto' }"
    modal
    @update:visible="emit('update:visible', $event)"
    @hide="closeImportDialog"
  >
    <div class="flex flex-col gap-shr-lg font-poppins">
      <div
        class="rounded-shr-12 border border-brand-primary-light bg-neutral-background p-shr-lg sm:p-shr-xl"
      >
        <h2 class="text-role-card-title font-semibold text-neutral-text">Bulk user import</h2>
        <p class="mt-shr-xs text-role-body text-neutral-text">
          Prepare your file, review every row, then import the valid CSV in one step.
        </p>
        <p class="mt-shr-sm text-role-caption text-neutral-text-secondary">
          Required columns: Name, Email, EmployeeId, DateOfBirth, Team, Role, Status. Dates may use
          YYYY-MM-DD, DD-MM-YYYY, or DD/MM/YYYY; blank status defaults to Active.
        </p>
      </div>

      <section
        class="rounded-shr-12 border border-neutral-divider bg-neutral-surface p-shr-lg sm:p-shr-xl"
        aria-labelledby="csv-template-title"
      >
        <div class="mb-shr-md flex items-start gap-shr-md">
          <span
            class="flex size-shr-3xl shrink-0 items-center justify-center rounded-shr-pill bg-brand-primary-light text-role-label font-semibold text-brand-primary"
            aria-hidden="true"
            >1</span
          >
          <div>
            <h2
              id="csv-template-title"
              class="text-role-card-title font-semibold text-neutral-text"
            >
              Prepare your CSV
            </h2>
            <p class="mt-shr-xs text-role-caption text-neutral-text">
              Start with the template to match the required headers and sample values.
            </p>
          </div>
        </div>
        <div class="flex flex-col gap-shr-md sm:flex-row sm:flex-wrap sm:items-center">
          <a
            ref="templateDownloadLink"
            :href="importTemplateHref"
            download="users-template.csv"
            class="sr-only"
            aria-hidden="true"
            tabindex="-1"
          >
            Download user CSV template
          </a>
          <AppButton
            label="Download template"
            icon="pi pi-download"
            variant="primary"
            @click="downloadTemplate"
          />
          <input
            ref="csvInput"
            type="file"
            accept=".csv,text/csv"
            class="sr-only"
            aria-label="Choose a CSV file"
            aria-controls="csv-preview"
            @change="handleCsvFileChange"
          />
          <AppButton
            :label="selectedImportFile ? 'Choose a different file' : 'Choose CSV file'"
            icon="pi pi-upload"
            variant="secondary"
            :disabled="isSubmittingImport"
            @click="csvInput?.click()"
          />
        </div>
      </section>

      <section
        v-if="selectedImportFile"
        class="flex min-w-0 flex-col gap-shr-md rounded-shr-12 border border-brand-secondary bg-brand-secondary-light p-shr-lg sm:flex-row sm:items-center sm:justify-between"
        aria-label="Selected CSV file"
        aria-live="polite"
      >
        <div class="flex min-w-0 items-start gap-shr-md">
          <span
            class="flex size-shr-6xl shrink-0 items-center justify-center rounded-shr-pill bg-neutral-surface text-brand-primary"
            aria-hidden="true"
          >
            <i class="pi pi-file text-role-body"></i>
          </span>
          <div class="min-w-0">
            <p class="truncate text-role-label font-medium text-neutral-text">
              {{ selectedImportFile.name }}
            </p>
            <p class="mt-shr-xs text-role-caption text-neutral-text-secondary">
              {{ formatFileSize(selectedImportFile.size) }}
              <span v-if="importRows.length"> · {{ importRows.length }} rows detected</span>
            </p>
          </div>
        </div>
        <span
          v-if="isPreparingImport"
          class="inline-flex items-center gap-shr-sm text-role-label font-medium text-brand-primary"
          role="status"
          aria-live="polite"
        >
          <i class="pi pi-spin pi-spinner" aria-hidden="true"></i>Preparing preview…
        </span>
        <span
          v-else-if="importRows.length"
          class="inline-flex items-center gap-shr-sm text-role-label font-medium text-semantic-success"
          role="status"
        >
          <i class="pi pi-check-circle" aria-hidden="true"></i>Preview ready
        </span>
      </section>

      <p
        v-if="fileError"
        class="flex items-start gap-shr-sm rounded-shr-4 border border-semantic-error bg-semantic-error/8 p-shr-md text-role-label font-medium text-semantic-error"
        role="alert"
      >
        <i class="pi pi-exclamation-circle mt-shr-xs" aria-hidden="true"></i>
        {{ fileError }}
      </p>

      <UserImportPreview v-if="importRows.length" :rows="importRows" />
      <UserImportResult
        :success="importSuccess"
        :validation-errors="importValidationErrors"
        :failure="importFailure"
      />
    </div>
    <template #footer>
      <div class="w-full px-shr-lg py-shr-md sm:px-shr-xl">
        <DialogFooter
          @cancel="closeImportDialog"
          @submit="onSubmit"
          :saveLabel="isSubmittingImport ? 'Importing…' : 'Import CSV'"
          :saveDisabled="isPreparingImport || isSubmittingImport || !!importSuccess"
          :saveLoading="isSubmittingImport"
        />
      </div>
    </template>
  </AppDialog>
</template>
