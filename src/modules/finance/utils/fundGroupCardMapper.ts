import type { AppCardModel } from '@/shared/types/appCard.types'
import type { FundGroupDto } from '../types/fundGroup.types'

export const fundGroupCardMapper = (
  group: FundGroupDto,
  coordinatorName: (id: string | null) => string,
): AppCardModel => ({
  title: group.name,
  description: group.description,
  emptyDescription: 'No description',
  avatar: { kind: 'fund-group' },
  meta: [
    {
      key: 'members',
      icon: 'pi pi-users',
      label: 'Members',
      value: String(group.selectedUsers.length),
    },
    {
      key: 'coordinator',
      icon: 'pi pi-user',
      label: 'Coordinator',
      value: coordinatorName(group.coordinatorId),
    },
  ],
})
