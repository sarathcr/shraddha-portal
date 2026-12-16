<script setup lang="ts">
import { AppColumn, AppDataTable } from '@/shared/components'
import type { Mom } from '@/modules/committee/types/committee.types'

defineProps<{
  moms: Mom[]
}>()
</script>

<template>
  <div class="bg-white rounded-md shadow-md w-full p-4 flex flex-col gap-2">
    <h2>Recent MOM</h2>

    <div class="overflow-x-auto">
      <AppDataTable :value="moms" :rows="5" tableStyle="min-width: 30rem">
        <AppColumn field="date" header="Date" />
        <AppColumn header="Link">
          <template #body="slotProps">
            <a
              :href="slotProps.data.pdfUrl"
              target="_blank"
              rel="noopener"
              class="text-indigo-600 hover:underline"
            >
              View Mom
            </a>
          </template>
        </AppColumn>
      </AppDataTable>
    </div>
  </div>
</template>
