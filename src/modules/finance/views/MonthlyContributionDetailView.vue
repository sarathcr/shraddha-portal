<script setup lang="ts">
import { computed } from 'vue'
import { useDocumentTitle } from '@/shared/composables/useDocumentTitle'
import { AppAlert, AppBadge, AppButton, AppToast, NoData, PageLayout } from '@/shared/components'
import CommitteeContext from '../components/CommitteeContext.vue'
import CollectionDetailPanel from '../components/CollectionDetailPanel.vue'
import CollectionDetailState from '../components/CollectionDetailState.vue'
import CollectionGroupsSection from '../components/CollectionGroupsSection.vue'
import { useMonthlyContributionDetail } from '../composables/useMonthlyContributionDetail'
import { inactiveCommitteeNotice } from '../utils/committeeDisplay'
import { collectionStatusBadge, formatAmount } from '../utils/collectionDisplay'
import { downloadCsv, monthlyCsvFilename, toCollectionCsv } from '../utils/collectionCsv'

const {
  detail,
  loading,
  error,
  notFound,
  load,
  committee,
  isCommitteeActive,
  canEditCollection,
  canDeleteCollection,
  goBack,
  amounts,
  transfers,
  month,
  monthLabel,
} = useMonthlyContributionDetail()

/** Every member of every fund group in the month, as CSV; available to read-only users too */
const exportCsv = (): void => {
  if (!detail.value?.fundGroups.length) return
  downloadCsv(monthlyCsvFilename(month.value), toCollectionCsv(detail.value.fundGroups))
}

const pageTitle = computed(() => `Monthly Contribution – ${monthLabel.value}`)
useDocumentTitle(pageTitle)
</script>

<template>
  <PageLayout
    :title="pageTitle"
    subtitle="View the collection status of each fund group."
    backLabel="Back to Fund Collections"
    @back="goBack"
  >
    <template v-if="detail" #actions>
      <AppButton
        label="Export CSV"
        icon="pi pi-download"
        variant="primary"
        :disabled="detail.fundGroups.length === 0"
        data-testid="export-csv"
        @click="exportCsv"
      />
    </template>
    <AppToast />
    <CollectionDetailPanel>
      <CollectionDetailState
        v-if="!detail"
        :loading="loading"
        :notFound="notFound"
        :error="error"
        notFoundText="Month not found"
        @back="goBack"
        @retry="load"
      />

      <template v-else>
        <div class="flex flex-wrap items-center justify-between gap-shr-md">
          <CommitteeContext v-if="committee" :committee="committee" />
          <div
            class="flex items-center gap-shr-md font-poppins text-role-label text-neutral-text-secondary"
          >
            <span data-testid="month-expected"
              >Expected {{ formatAmount(detail.expectedAmount) }}</span
            >
            <span data-testid="month-collected">
              Collected {{ formatAmount(detail.collectedAmount) }}
            </span>
            <AppBadge
              :value="collectionStatusBadge(detail.status).label"
              :tone="collectionStatusBadge(detail.status).tone"
              data-testid="month-status"
            />
          </div>
        </div>

        <AppAlert
          v-if="committee && !isCommitteeActive"
          tone="info"
          :message="inactiveCommitteeNotice(committee)"
          data-testid="inactive-committee-notice"
        />

        <NoData
          v-if="detail.fundGroups.length === 0"
          class="rounded-shr-12 border border-neutral-divider bg-neutral-surface shadow-shr-subtle"
          data-testid="no-fund-groups"
        />
        <CollectionGroupsSection
          v-else
          :groups="detail.fundGroups"
          :canEdit="canEditCollection"
          :canDelete="canDeleteCollection"
          :amounts="amounts"
          :transfers="transfers"
        />
      </template>
    </CollectionDetailPanel>
  </PageLayout>
</template>
