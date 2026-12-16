<script setup lang="ts">
import { MODULE_IDS } from '@/core/permissions/moduleIds'
import { computed, onMounted, ref } from 'vue'
import {
  AccordionRow,
  AppAlert,
  AppBadge,
  AppButton,
  AppSkeleton,
  EmptyState,
} from '@/shared/components'
import { useModulePermissions } from '@/shared/composables/useModulePermissions'
import CommitteeSelect from './CommitteeSelect.vue'
import MonthlyCollectionSettingsForm from './MonthlyCollectionSettingsForm.vue'
import { useCommitteeSelection } from '../composables/useCommitteeSelection'
import { useCollectionSettings } from '../composables/useCollectionSettings'
import { amountLockedNotice, earliestUpcomingCommittee } from '../utils/committeeDisplay'
import { formatRupees } from '../utils/collectionDisplay'

/**
 * Settings › General › Monthly Collection, as one accordion: expanded by default, with the
 * selected committee's amount in the header. The body stays mounted while collapsed, so the
 * committee and unsaved input survive.
 */
// Defaults to the earliest upcoming committee: the only kind whose amount can still be set
const selection = useCommitteeSelection({ preferDefault: earliestUpcomingCommittee })
const { committees, selectedCommittee, selectedCommitteeId, selectCommittee } = selection
const { canUpdate } = useModulePermissions(MODULE_IDS.FundCollection)

const settingsState = useCollectionSettings(selectedCommitteeId, async () => {
  await selection.load()
  await settingsState.load()
})
const { settings, loading, error, saving, save } = settingsState

const formRef = ref<InstanceType<typeof MonthlyCollectionSettingsForm> | null>(null)
const lockedNotice = computed(() => {
  const committee = selectedCommittee.value
  if (!committee || !settings.value || settings.value.editable) return null
  return amountLockedNotice(committee, Boolean(earliestUpcomingCommittee(committees.value)))
})

const onSave = async (amount: number): Promise<void> => {
  const result = await save(amount)
  const message = result.ok ? null : result.fieldErrors.monthlyAmountPerMember
  if (message) formRef.value?.setFieldError(message)
}

const expanded = ref(true)
const badge = computed(() => {
  if (!settings.value) return null
  const amount = settings.value.monthlyAmountPerMember
  return amount === null
    ? { label: 'Not configured', tone: 'warning' as const }
    : { label: `${formatRupees(amount)} / member`, tone: 'brand' as const }
})

onMounted(selection.load)
</script>

<template>
  <AccordionRow
    :expanded="expanded"
    panelId="monthly-collection-settings-panel"
    :toggleLabel="`Monthly Collection, ${badge?.label ?? 'loading'}`"
    panelLabel="Monthly Collection settings"
    keepMounted
    data-testid="monthly-collection-settings"
    @toggle="expanded = !expanded"
  >
    <template #header="{ expanded: open }">
      <span class="flex w-full flex-wrap items-center gap-shr-md font-poppins">
        <span
          class="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-primary-light text-brand-primary"
          aria-hidden="true"
        >
          <i class="pi pi-wallet"></i>
        </span>
        <span class="flex min-w-0 flex-1 flex-col">
          <span class="text-role-body font-semibold text-neutral-text">Monthly Collection</span>
          <span class="text-role-caption text-neutral-text-muted">
            Amount each member contributes per month, per committee year
          </span>
        </span>
        <AppBadge
          v-if="badge"
          :value="badge.label"
          :tone="badge.tone"
          data-testid="monthly-amount-badge"
        />
        <i
          class="pi text-neutral-text-muted"
          :class="open ? 'pi-chevron-up' : 'pi-chevron-down'"
          aria-hidden="true"
        ></i>
      </span>
    </template>

    <div class="flex flex-col gap-shr-lg">
      <AppAlert
        v-if="selection.error.value"
        tone="error"
        title="Unable to load committees"
        :message="selection.error.value"
        data-testid="committee-error"
      >
        <template #actions>
          <AppButton
            label="Retry"
            icon="pi pi-refresh"
            variant="secondary"
            size="small"
            @click="selection.retry"
          />
        </template>
      </AppAlert>

      <EmptyState
        v-else-if="selection.loaded.value && !committees.length"
        title="No committees found"
        icon="pi pi-users"
        data-testid="no-committee"
      />

      <template v-else>
        <CommitteeSelect
          :committees="committees"
          :modelValue="selectedCommitteeId"
          :loading="selection.loading.value"
          @update:modelValue="selectCommittee"
        />
        <AppAlert
          v-if="lockedNotice"
          tone="info"
          :message="lockedNotice"
          data-testid="amount-locked-notice"
        />
        <AppAlert v-if="error" tone="error" :message="error" data-testid="settings-error">
          <template #actions>
            <AppButton
              label="Retry"
              icon="pi pi-refresh"
              variant="secondary"
              size="small"
              @click="settingsState.load"
            />
          </template>
        </AppAlert>
        <AppSkeleton
          v-else-if="loading || !settings"
          height="6rem"
          data-testid="settings-loading"
        />
        <MonthlyCollectionSettingsForm
          v-else
          ref="formRef"
          :settings="settings"
          :canUpdate="canUpdate"
          :saving="saving"
          @save="onSave"
        />
      </template>
    </div>
  </AccordionRow>
</template>
