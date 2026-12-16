import { MODULE_IDS } from '@/core/permissions/moduleIds'
import { computed, type Ref } from 'vue'
import { useModulePermissions } from '@/shared/composables/useModulePermissions'
import type { FundCollectionCommitteeDto } from '../types/fundCollection.types'

/**
 * Single source of truth for Fund Collection writes: only the Active committee is writable,
 * and each action also needs its Finance permission. Fund groups have no committee and use
 * `useModulePermissions(MODULE_IDS.FundCollection)` directly.
 */
export function useFundAccess(committee: Ref<FundCollectionCommitteeDto | null | undefined>) {
  const { canCreate, canUpdate, canDelete } = useModulePermissions(MODULE_IDS.FundCollection)
  const isCommitteeActive = computed(() => Boolean(committee.value?.isActive))

  return {
    isCommitteeActive,
    /** Create Voluntary Contribution and Generate Contribution */
    canCreateCollection: computed(() => isCommitteeActive.value && canCreate.value),
    /** Edit Voluntary Contribution, Add and Edit Amount, and Transfer to Treasurer */
    canEditCollection: computed(() => isCommitteeActive.value && canUpdate.value),
    /** Delete Voluntary Contribution and Delete Amount */
    canDeleteCollection: computed(() => isCommitteeActive.value && canDelete.value),
  }
}
