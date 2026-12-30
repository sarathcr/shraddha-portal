<script setup lang="ts">
import { onMounted, ref } from 'vue'
import {
  AppAlert,
  AppSkeleton,
  AppTabList,
  AppTabPanel,
  AppTabPanels,
  AppTabs,
  AppToast,
  NoData,
  PageLayout,
} from '@/shared/components'
import CommitteeSelect from '../components/CommitteeSelect.vue'
import CommitteeCollectionSummary from '../components/CommitteeCollectionSummary.vue'
import MonthlyContributionTab from '../components/MonthlyContributionTab.vue'
import VoluntaryContributionTab from '../components/VoluntaryContributionTab.vue'
import { useCommitteeSelection } from '../composables/useCommitteeSelection'
import { useListingQuery } from '../composables/useListingQuery'
import { useFundAccess } from '../composables/useFundAccess'
import { inactiveCommitteeNotice } from '../utils/committeeDisplay'
import type { FundCollectionTab } from '../types/fundCollection.types'

const TABS: readonly FundCollectionTab[] = ['monthly', 'voluntary']
const TAB_ITEMS = [
  {
    value: 'monthly',
    title: 'Monthly Contribution',
    icon: 'pi pi-calendar',
    testId: 'tab-monthly',
  },
  {
    value: 'voluntary',
    title: 'Voluntary Contribution',
    icon: 'pi pi-wallet',
    testId: 'tab-voluntary',
  },
]

const listing = useListingQuery(TABS)
const { tab, view, search, setTab, setView, setSearch } = listing
const selection = useCommitteeSelection({ normalizeQuery: listing.normalizeQuery })
const {
  committees,
  selectedCommittee,
  selectedCommitteeId,
  loading: committeesLoading,
  loaded: committeesLoaded,
  error: committeesError,
  selectCommittee,
} = selection
const { isCommitteeActive, canCreateCollection, canEditCollection, canDeleteCollection } =
  useFundAccess(selectedCommittee)

// Remounts the tab panel so its listing reloads with the committee's current status
const refreshKey = ref(0)
const reloadAfterConflict = async (): Promise<void> => {
  await selection.load()
  refreshKey.value += 1
}

onMounted(selection.load)
</script>

<template>
  <PageLayout title="Fund Collections">
    <template v-if="!committeesError && (committees.length || !committeesLoaded)" #actions>
      <CommitteeSelect
        :committees="committees"
        :modelValue="selectedCommitteeId"
        :loading="committeesLoading"
        @update:modelValue="selectCommittee"
      />
    </template>
    <AppToast />

    <AppAlert
      v-if="committeesError"
      tone="error"
      title="Unable to load committees"
      :message="committeesError"
      data-testid="committee-error"
    />

    <div
      v-else-if="committeesLoaded && !committees.length"
      class="w-full overflow-hidden rounded-shr-12 border border-neutral-divider bg-neutral-surface shadow-shr-subtle"
      data-testid="no-committee"
    >
      <div class="border-b border-neutral-divider p-4 sm:px-6">
        <AppAlert
          tone="info"
          message="A committee is required to manage fund collections."
          data-testid="committee-required-note"
        />
      </div>
      <NoData />
    </div>

    <AppSkeleton v-else-if="!selectedCommittee" height="20rem" data-testid="committee-loading" />

    <template v-else>
      <AppAlert
        v-if="!isCommitteeActive"
        tone="info"
        :message="inactiveCommitteeNotice(selectedCommittee)"
        data-testid="inactive-committee-notice"
      />

      <CommitteeCollectionSummary :committeeId="selectedCommittee.id" />

      <div
        class="w-full overflow-hidden rounded-shr-12 border border-neutral-divider bg-neutral-surface shadow-shr-subtle"
      >
        <AppTabs :value="tab" data-testid="collection-tabs" @update:value="setTab">
          <div class="border-b border-neutral-divider">
            <AppTabList :tabs="TAB_ITEMS" :selected-value="tab" />
          </div>
          <AppTabPanels class="!p-0">
            <AppTabPanel value="monthly">
              <MonthlyContributionTab
                v-if="tab === 'monthly'"
                :key="`monthly-${selectedCommittee.id}-${refreshKey}`"
                :committee="selectedCommittee"
                :view="view"
                @update:view="setView"
              />
            </AppTabPanel>
            <AppTabPanel value="voluntary">
              <VoluntaryContributionTab
                v-if="tab === 'voluntary'"
                :key="`voluntary-${selectedCommittee.id}-${refreshKey}`"
                :committee="selectedCommittee"
                :view="view"
                :canCreate="canCreateCollection"
                :canEdit="canEditCollection"
                :canDelete="canDeleteCollection"
                :search="search"
                @update:view="setView"
                @update:search="setSearch"
                @conflict="reloadAfterConflict"
              />
            </AppTabPanel>
          </AppTabPanels>
        </AppTabs>
      </div>
    </template>
  </PageLayout>
</template>
