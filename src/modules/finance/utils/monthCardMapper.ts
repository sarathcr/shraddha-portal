import type { AppCardModel } from '@/shared/types/appCard.types'
import type { MonthlyContributionSummaryDto } from '../types/fundCollection.types'
import {
  collectionStatusBadge,
  formatAmount,
  formatMonth,
  formatPendingGroups,
} from './collectionDisplay'

/** Same fields as the Monthly table: Collected and Pending Groups (`—` before generate) */
export const monthCardMapper = (month: MonthlyContributionSummaryDto): AppCardModel => ({
  title: formatMonth(month.month),
  avatar: { icon: 'pi pi-calendar' },
  status: collectionStatusBadge(month.status),
  meta: [
    {
      key: 'collected',
      icon: 'pi pi-wallet',
      label: 'Collected',
      value: formatAmount(month.collectedAmount),
      emphasis: true,
    },
    {
      key: 'pendingGroups',
      icon: 'pi pi-users',
      label: 'Pending Groups',
      value: formatPendingGroups(month.pendingGroups),
    },
  ],
})
