import { MODULE_IDS } from '@/core/permissions/moduleIds'
import type { CustomRouteRecordRaw } from './routeTypes'

const FUND_GROUP_META = {
  requiresAuth: true,
  moduleId: MODULE_IDS.FundGroups,
  permission: 'READ',
} as const
const FUND_COLLECTION_META = {
  requiresAuth: true,
  moduleId: MODULE_IDS.FundCollection,
  permission: 'READ',
} as const

/** Finance pages, and Settings › General (finance-owned), as children of the dashboard layout */
export const financeRoutes: CustomRouteRecordRaw[] = [
  {
    path: 'finance',
    component: () => import('@/modules/finance/views/FinanceLandingView.vue'),
    meta: { requiresAuth: true, moduleId: MODULE_IDS.Finance, permission: 'READ' },
  },
  {
    path: 'finance/fund-groups',
    component: () => import('@/modules/finance/views/FundGroupListView.vue'),
    meta: { ...FUND_GROUP_META },
  },
  {
    path: 'finance/fund-groups/:id',
    component: () => import('@/modules/finance/views/FundGroupDetailView.vue'),
    meta: { ...FUND_GROUP_META },
  },
  {
    path: 'finance/fund-collection',
    component: () => import('@/modules/finance/views/FundCollectionView.vue'),
    meta: { ...FUND_COLLECTION_META },
  },
  {
    path: 'finance/fund-collection/monthly/:month',
    component: () => import('@/modules/finance/views/MonthlyContributionDetailView.vue'),
    meta: { ...FUND_COLLECTION_META },
  },
  {
    path: 'finance/fund-collection/voluntary/:id',
    component: () => import('@/modules/finance/views/VoluntaryContributionDetailView.vue'),
    meta: { ...FUND_COLLECTION_META },
  },
  {
    // Fund group details moved to Fund Group; keeps old links working
    path: 'finance/fund-collection/:id',
    redirect: (to) => `/admin/finance/fund-groups/${String(to.params.id)}`,
  },
  {
    path: 'settings/general',
    alias: '/settings/general',
    component: () => import('@/modules/finance/views/GeneralSettingsView.vue'),
    meta: {
      requiresAuth: true,
      moduleId: MODULE_IDS.GeneralSettings,
      permission: 'READ',
    },
  },
]
