<script setup lang="ts">
import { AppColumn, AppDataTable } from '@/shared/components'

defineProps<{
  birthdayGift: { month: string; totalCelebrated: number }[]
}>()
</script>

<template>
  <div class="bg-white rounded-md shadow-md w-full p-4 flex flex-col gap-2">
    <h2>Birthday</h2>

    <div class="overflow-x-auto max-h-64 overflow-y-auto">
      <AppDataTable :value="birthdayGift" :rows="5" tableStyle="min-width: 30rem">
        <AppColumn field="month" header="Month" />
        <AppColumn field="totalCelebrated" header="Number of Birthdays celebrated" />
      </AppDataTable>
    </div>
  </div>
</template>
