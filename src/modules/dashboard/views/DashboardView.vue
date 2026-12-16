<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { canPerformAction } from '@/core/permissions/permissionChecker'
import { MODULE_IDS } from '@/core/permissions/moduleIds'
import { AppSkeleton, AppStatCard, PermissionEmptyState } from '@/shared/components'
import DashboardHero from '../components/DashboardHero.vue'
import NotificationCard from '../components/NotificationCard.vue'
import RecentEventsCard from '../components/RecentEventsCard.vue'
import RevenueStreamCard from '../components/RevenueStreamCard.vue'
import TournamentsCard from '../components/TournamentsCard.vue'
import DashboardWidget from '../components/DashboardWidget.vue'
import { isTournamentsEnabled } from '../config/dashboardPermissions'
import { useDashboard } from '../composables/useDashboard'
import { useDashboardAccess } from '../composables/useDashboardAccess'
import { formatInr, formatPercent, percentChange } from '../utils/dashboardCalculations'

const { can, hasAny, widgets: visibleWidgets } = useDashboardAccess()
const { widgets, loadAll, retry } = useDashboard()
const tournamentsEnabled = isTournamentsEnabled()
/** Same check as the `/activities` route meta, so the button and the route agree */
const canViewAllActivities = computed(() => canPerformAction(MODULE_IDS.Dashboard, 'READ'))

onMounted(() => loadAll(visibleWidgets.value))

const summary = computed(() => widgets.summary.data)

interface KpiCard {
  key: string
  title: string
  value: string
  icon: string
  color: 'indigo' | 'emerald' | 'blue' | 'orange'
  trendValue?: string
  trendDirection: 'up' | 'down' | 'neutral'
  trendLabel: string
}

const trendOf = (
  current: number,
  previous: number,
): Pick<KpiCard, 'trendValue' | 'trendDirection'> => {
  const change = percentChange(current, previous)
  return {
    trendValue: change === null ? undefined : formatPercent(change),
    trendDirection: change === null || change === 0 ? 'neutral' : change > 0 ? 'up' : 'down',
  }
}

const cards = computed<KpiCard[]>(() => {
  const data = summary.value
  if (!data) return []
  const list: KpiCard[] = []
  if (can.events.value)
    list.push({
      key: 'events',
      title: 'Total Events',
      value: String(data.totalEvents),
      icon: 'pi-calendar',
      color: 'indigo',
      trendLabel: 'vs previous period',
      ...trendOf(data.totalEvents, data.eventsPreviousPeriod),
    })
  if (can.finance.value)
    list.push({
      key: 'funds',
      title: 'Total Funds',
      value: formatInr(data.totalFunds),
      icon: 'pi-wallet',
      color: 'emerald',
      trendLabel: 'vs previous period',
      ...trendOf(data.totalFunds, data.fundsPreviousPeriod),
    })
  if (can.members.value)
    list.push({
      key: 'members',
      title: 'Active Members',
      value: String(data.activeMembers),
      icon: 'pi-users',
      color: 'blue',
      trendValue: `+${data.newMembersThisMonth} new`,
      trendDirection: 'up',
      trendLabel: 'this month',
    })
  if (can.approvals.value)
    list.push({
      key: 'reviews',
      title: 'Pending Reviews',
      value: String(data.pendingReviews),
      icon: 'pi-inbox',
      color: 'orange',
      trendValue: `${data.urgentReviews} urgent`,
      trendDirection: data.urgentReviews > 0 ? 'down' : 'neutral',
      trendLabel: 'awaiting action',
    })
  return list
})

const expectedCards = computed(
  () =>
    [can.events.value, can.finance.value, can.members.value, can.approvals.value].filter(Boolean)
      .length,
)
</script>

<template>
  <div class="flex w-full flex-col gap-shr-xl pb-shr-2xl">
    <DashboardHero />

    <PermissionEmptyState v-if="!hasAny" />

    <template v-else>
      <section
        v-if="widgets.summary.status !== 'ready' && visibleWidgets.includes('summary')"
        class="grid grid-cols-1 gap-shr-lg sm:grid-cols-2 xl:grid-cols-4"
      >
        <template v-if="widgets.summary.status === 'loading'">
          <AppSkeleton
            v-for="n in expectedCards"
            :key="n"
            width="100%"
            height="9rem"
            borderRadius="1rem"
          />
        </template>
        <DashboardWidget
          v-else
          class="sm:col-span-2 xl:col-span-4"
          title="Key figures"
          status="error"
          :error="widgets.summary.error"
          @retry="retry('summary')"
        />
      </section>

      <section
        v-else-if="cards.length"
        class="grid grid-cols-1 gap-shr-lg sm:grid-cols-2 xl:grid-cols-4"
      >
        <AppStatCard
          v-for="card in cards"
          :key="card.key"
          :title="card.title"
          :value="card.value"
          :icon="card.icon"
          :color="card.color"
          :trend-value="card.trendValue"
          :trend-direction="card.trendDirection"
          :trend-label="card.trendLabel"
        />
      </section>

      <div class="grid grid-cols-1 gap-shr-lg xl:grid-cols-2">
        <RecentEventsCard
          v-if="can.events.value"
          :events="widgets.events.data"
          :status="widgets.events.status"
          :error="widgets.events.error"
          @retry="retry('events')"
        />
        <RevenueStreamCard
          v-if="can.finance.value"
          :trend="widgets.finance.data"
          :status="widgets.finance.status"
          :error="widgets.finance.error"
          @retry="retry('finance')"
        />
        <TournamentsCard
          :enabled="tournamentsEnabled"
          :tournaments="widgets.tournaments.data"
          :status="widgets.tournaments.status"
          :error="widgets.tournaments.error"
          @retry="retry('tournaments')"
        />
        <NotificationCard
          :activities="widgets.activities.data"
          :status="widgets.activities.status"
          :error="widgets.activities.error"
          :can-view-all="canViewAllActivities"
          @retry="retry('activities')"
        />
      </div>
    </template>
  </div>
</template>
