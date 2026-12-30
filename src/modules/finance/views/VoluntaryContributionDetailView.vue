<script setup lang="ts">
import { computed } from 'vue'
import { useDocumentTitle } from '@/shared/composables/useDocumentTitle'
import { AppAlert, AppBadge, AppButton, AppToast, NoData, PageLayout } from '@/shared/components'
import { formatDate } from '@/shared/utils/dateUtils'
import CommitteeContext from '../components/CommitteeContext.vue'
import CollectionDetailPanel from '../components/CollectionDetailPanel.vue'
import CollectionDetailState from '../components/CollectionDetailState.vue'
import CollectionGroupsSection from '../components/CollectionGroupsSection.vue'
import { downloadCsv, toCollectionCsv, voluntaryCsvFilename } from '../utils/collectionCsv'
import { useVoluntaryContributionDetail } from '../composables/useVoluntaryContributionDetail'
import { inactiveCommitteeNotice } from '../utils/committeeDisplay'
import { collectionStatusBadge, formatCurrency } from '../utils/collectionDisplay'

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
} = useVoluntaryContributionDetail()

const pageTitle = computed(() =>
  detail.value ? `Voluntary Contribution – ${detail.value.name}` : 'Voluntary Contribution',
)
useDocumentTitle(pageTitle)

const groups = computed(() => detail.value?.fundGroups ?? [])

/** Every fund group; voluntary contributions have no due amount */
const exportAll = (): void => {
  if (!detail.value || !groups.value.length) return
  downloadCsv(
    voluntaryCsvFilename(detail.value.name),
    toCollectionCsv(groups.value, { showDue: false }),
  )
}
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
        @click="exportAll"
      />
    </template>
    <AppToast />
    <CollectionDetailPanel>
      <CollectionDetailState
        v-if="!detail"
        :loading="loading"
        :notFound="notFound"
        :error="error"
        notFoundText="Voluntary contribution not found"
        @back="goBack"
        @retry="load"
      />

      <template v-else>
        <section class="flex flex-col gap-shr-sm font-poppins" data-testid="voluntary-context">
          <div class="flex flex-wrap items-center justify-between gap-shr-md">
            <CommitteeContext v-if="committee" :committee="committee" />
            <AppBadge
              :value="collectionStatusBadge(detail.status).label"
              :tone="collectionStatusBadge(detail.status).tone"
              data-testid="voluntary-status"
            />
          </div>
          <p
            class="text-role-body"
            :class="detail.description ? 'text-neutral-text-secondary' : 'text-neutral-text-muted'"
          >
            {{ detail.description || 'No description' }}
          </p>
          <p class="text-role-label text-neutral-text-secondary">
            Created {{ formatDate(detail.createdOn) }} ·
            <span data-testid="voluntary-collected">
              Collected {{ formatCurrency(detail.collectedAmount) }}
            </span>
          </p>
        </section>

        <AppAlert
          v-if="committee && !isCommitteeActive"
          tone="info"
          :message="inactiveCommitteeNotice(committee)"
          data-testid="inactive-committee-notice"
        />

        <NoData
          v-if="detail.fundGroups.length === 0"
          class="rounded-shr-12 border border-neutral-divider bg-neutral-surface shadow-shr-subtle"
        />
        <CollectionGroupsSection
          v-else
          :groups="detail.fundGroups"
          :showDue="false"
          :canEdit="canEditCollection"
          :canDelete="canDeleteCollection"
          :amounts="amounts"
          :transfers="transfers"
        />
      </template>
    </CollectionDetailPanel>
  </PageLayout>
</template>
