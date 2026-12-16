import { describe, expect, it } from 'vitest'
import type { RouteLocationNormalized } from 'vue-router'
import router from '@/core/router'
import { MODULE_IDS } from '@/core/permissions/moduleIds'

const leaf = (path: string) => router.resolve(path).matched.at(-1)!

describe('finance routes', () => {
  it.each([
    ['/admin/finance/fund-groups', '/admin/finance/fund-groups', MODULE_IDS.FundGroups],
    ['/admin/finance/fund-groups/fg-1', '/admin/finance/fund-groups/:id', MODULE_IDS.FundGroups],
    ['/admin/finance/fund-collection', '/admin/finance/fund-collection', MODULE_IDS.FundCollection],
    [
      '/admin/finance/fund-collection/monthly/2026-03',
      '/admin/finance/fund-collection/monthly/:month',
      MODULE_IDS.FundCollection,
    ],
    [
      '/admin/finance/fund-collection/voluntary/vc-1',
      '/admin/finance/fund-collection/voluntary/:id',
      MODULE_IDS.FundCollection,
    ],
  ])('%s needs the exact submodule read permission', (path, record, moduleId) => {
    const match = leaf(path)
    expect(match.path).toBe(record)
    expect(match.meta).toMatchObject({ requiresAuth: true, moduleId, permission: 'READ' })
  })

  it('routes Settings › General with its exact module read permission', () => {
    const match = leaf('/settings/general?committeeId=c-1')
    expect(match.path).toBe('/settings/general')
    expect(match.meta).toMatchObject({
      requiresAuth: true,
      moduleId: MODULE_IDS.GeneralSettings,
      permission: 'READ',
    })
  })

  it('redirects old fund group detail links to Fund Group', () => {
    const match = leaf('/admin/finance/fund-collection/fg-1')
    expect(match.path).toBe('/admin/finance/fund-collection/:id')
    const redirect = match.redirect as (to: RouteLocationNormalized) => string
    expect(redirect({ params: { id: 'fg-1' } } as unknown as RouteLocationNormalized)).toBe(
      '/admin/finance/fund-groups/fg-1',
    )
  })
})
