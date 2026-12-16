<script setup lang="ts">
import { computed } from 'vue'
import { BaseTable, TruncatedText } from '@/shared/components'
import type { ColumnDef, RowData } from '@/shared/types/baseTable.model'
import type { UserImportRow } from '../utils/userImport'

const props = defineProps<{
  rows: UserImportRow[]
}>()

const columns: ColumnDef[] = [
  { label: 'Row', key: 'row', sortable: false },
  { label: 'User', key: 'name', sortable: false },
  { label: 'Employee ID', key: 'employee-id', sortable: false },
  { label: 'Date of Birth', key: 'date-of-birth', sortable: false },
  { label: 'Team', key: 'team', sortable: false },
  { label: 'Role', key: 'role', sortable: false },
  { label: 'Status', key: 'status', sortable: false },
]

const previewRows = computed(
  () =>
    props.rows.map((row) => ({
      ...row,
      row: row.rowNumber,
      'employee-id': row.employeeId,
      'date-of-birth': row.dob,
      status: row.statusLabel,
    })) as RowData[],
)
</script>

<template>
  <section
    class="flex flex-col gap-shr-md rounded-shr-12 border border-neutral-divider bg-neutral-surface p-shr-lg sm:p-shr-xl"
    aria-labelledby="csv-preview-title"
  >
    <div class="flex items-start gap-shr-md">
      <span
        class="flex size-shr-3xl shrink-0 items-center justify-center rounded-shr-pill bg-brand-primary-light text-role-label font-semibold text-brand-primary"
        aria-hidden="true"
        >2</span
      >
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center justify-between gap-shr-sm">
          <h2 id="csv-preview-title" class="text-role-card-title font-semibold text-neutral-text">
            Review rows
          </h2>
          <span class="text-role-caption text-neutral-text-secondary">
            {{ rows.length }} {{ rows.length === 1 ? 'row' : 'rows' }}
          </span>
        </div>
      </div>
    </div>
    <div
      id="csv-preview"
      class="max-h-80 overflow-auto rounded-shr-4 border border-neutral-divider bg-neutral-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
      role="region"
      aria-label="CSV row preview; scroll horizontally to view all columns"
      tabindex="0"
    >
      <BaseTable
        class="csv-preview-table"
        :columns="columns"
        :rows="previewRows"
        :totalRecords="previewRows.length"
        :paginator="false"
        minWidth="52rem"
      >
        <template #body-row="{ value }">
          <span class="whitespace-nowrap text-role-body font-normal">{{ value }}</span>
        </template>
        <template #body-name="{ value }">
          <TruncatedText :text="value" class="text-role-body font-normal" />
        </template>
        <template #body-employee-id="{ value }">
          <span class="whitespace-nowrap text-role-body font-normal">{{ value }}</span>
        </template>
        <template #body-date-of-birth="{ value }">
          <span class="whitespace-nowrap text-role-body font-normal">
            {{ value?.toLocaleDateString('en-GB') ?? '' }}
          </span>
        </template>
        <template #body-team="{ value }">
          <TruncatedText :text="value" class="text-role-body font-normal" />
        </template>
        <template #body-role="{ value }">
          <TruncatedText :text="value" class="text-role-body font-normal" />
        </template>
        <template #body-status="{ value }">
          <span class="whitespace-nowrap text-role-body font-normal">{{ value }}</span>
        </template>
      </BaseTable>
    </div>
  </section>
</template>
