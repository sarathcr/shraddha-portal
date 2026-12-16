<script setup lang="ts">
import { computed, toRef } from 'vue'
import { AppAlert, AppButton, AppSkeleton, AppStatCard } from '@/shared/components'
import { useCommitteeSummary } from '../composables/useCommitteeSummary'
import { formatRupees } from '../utils/collectionDisplay'

/** Monthly, Voluntary and Total Collected for the selected committee year */
const props = defineProps<{ committeeId: string | null }>()

const { summary, loading, error, load } = useCommitteeSummary(toRef(props, 'committeeId'))

const plural = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? '' : 's'}`

const cards = computed(() => {
  const s = summary.value
  if (!s) return []
  return [
    {
      key: 'monthly',
      title: 'Monthly Contributions',
      value: formatRupees(s.monthlyCollected),
      subtitle: `${s.monthsCompleted} of ${plural(s.monthsListed, 'month')} completed`,
      icon: 'pi-calendar',
      color: 'indigo' as const,
    },
    {
      key: 'voluntary',
      title: 'Voluntary Contributions',
      value: formatRupees(s.voluntaryCollected),
      subtitle: plural(s.voluntaryCount, 'contribution'),
      icon: 'pi-wallet',
      color: 'emerald' as const,
    },
    {
      key: 'total',
      title: 'Total Collected',
      value: formatRupees(s.totalCollected),
      subtitle: `${formatRupees(s.totalTransferred)} transferred to treasurer`,
      icon: 'pi-chart-line',
      color: 'blue' as const,
    },
  ]
})
</script>

<template>
  <AppAlert
    v-if="error"
    tone="error"
    title="Unable to load the summary"
    :message="error"
    data-testid="summary-error"
  >
    <template #actions>
      <AppButton
        label="Retry"
        icon="pi pi-refresh"
        variant="secondary"
        size="small"
        @click="load"
      />
    </template>
  </AppAlert>
  <div
    v-else
    class="grid grid-cols-1 gap-shr-md sm:grid-cols-2 lg:grid-cols-3"
    data-testid="committee-summary"
  >
    <template v-if="loading || !summary">
      <AppSkeleton v-for="index in 3" :key="index" height="8rem" data-testid="summary-skeleton" />
    </template>
    <template v-else>
      <AppStatCard
        v-for="card in cards"
        :key="card.key"
        :title="card.title"
        :value="card.value"
        :subtitle="card.subtitle"
        :icon="card.icon"
        :color="card.color"
        :data-testid="`summary-${card.key}`"
      />
    </template>
  </div>
</template>
