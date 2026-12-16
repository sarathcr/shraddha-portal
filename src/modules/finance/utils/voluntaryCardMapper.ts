import { formatDate } from '@/shared/utils/dateUtils'
import type { AppCardModel } from '@/shared/types/appCard.types'
import type { VoluntaryContributionDto } from '../types/fundCollection.types'
import { collectionStatusBadge, formatCurrency } from './collectionDisplay'

/** Same fields as the Voluntary table: status, Created On and Collected */
export const voluntaryCardMapper = (item: VoluntaryContributionDto): AppCardModel => ({
  title: item.name,
  description: item.description,
  emptyDescription: 'No description',
  avatar: { kind: 'contribution' },
  status: collectionStatusBadge(item.status),
  meta: [
    {
      key: 'createdOn',
      icon: 'pi pi-calendar',
      label: 'Created On',
      value: formatDate(item.createdOn),
    },
    {
      key: 'collected',
      icon: 'pi pi-wallet',
      label: 'Collected',
      value: formatCurrency(item.collectedAmount),
      emphasis: true,
    },
  ],
})
