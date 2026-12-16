import { MODULE_IDS } from '@/core/permissions/moduleIds'
import { computed, onMounted, ref, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useModulePermissions } from '@/shared/composables/useModulePermissions'
import { fundGroupService } from '../services/fundGroupService'
import { useDetailLoader } from './useCollectionDetail'
import { useFundGroupMembers } from './useFundGroupMembers'
import { useHistory } from '@/shared/composables/useHistory'
import type { FundCollectionUser, FundGroupDetailDto } from '../types/fundGroup.types'

/** The fund group's activity and change history, as on the Fund Groups list */
function useGroupHistory(group: Ref<FundGroupDetailDto | null>) {
  const history = useHistory()
  const openHistory = (): Promise<void> | undefined => {
    const current = group.value
    if (!current) return undefined
    const { id, name, description } = current
    return history.loadHistory('fundGroup', id, { kind: 'fundGroup', name, description })
  }
  return { history, openHistory }
}

/** Fund group detail: the group with its members, member changes, and Back keeping `view` */
export function useFundGroupDetail() {
  const route = useRoute()
  const router = useRouter()
  const { canUpdate, canDelete } = useModulePermissions(MODULE_IDS.FundGroups)

  const users = ref<FundCollectionUser[]>([])
  const {
    detail: group,
    loading,
    error,
    notFound,
    load,
  } = useDetailLoader(async (): Promise<FundGroupDetailDto> => {
    const [detail, userList] = await Promise.all([
      fundGroupService.getFundGroup(String(route.params.id)),
      fundGroupService.getUsers(),
    ])
    users.value = userList
    return detail
  })

  const members = useFundGroupMembers(group, users, load)

  const { history, openHistory } = useGroupHistory(group)

  const goBack = async (): Promise<void> => {
    const { view, search } = route.query
    await router.push({
      path: '/admin/finance/fund-groups',
      query: {
        ...(typeof view === 'string' ? { view } : {}),
        ...(typeof search === 'string' && search ? { search } : {}),
      },
    })
  }

  onMounted(load)

  return {
    group,
    loading,
    error,
    notFound,
    canManageMembers: computed(() => canUpdate.value),
    canRemoveMembers: computed(() => canDelete.value),
    history,
    openHistory,
    load,
    goBack,
    members,
  }
}
