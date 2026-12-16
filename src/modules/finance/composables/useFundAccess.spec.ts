import { describe, expect, it, vi } from 'vitest'
import { computed, ref } from 'vue'
import { useFundAccess } from './useFundAccess'
import type { FundCollectionCommitteeDto } from '../types/fundCollection.types'

const perms = vi.hoisted(() => ({ create: true, update: true, delete: true }))
vi.mock('@/shared/composables/useModulePermissions', () => ({
  useModulePermissions: (moduleId: string) => {
    if (moduleId !== '14') throw new Error(`unexpected module ID ${moduleId}`)
    return {
      canCreate: computed(() => perms.create),
      canUpdate: computed(() => perms.update),
      canDelete: computed(() => perms.delete),
    }
  },
}))

const committee = (isActive: boolean): FundCollectionCommitteeDto => ({
  id: 'c',
  year: '2026',
  startDate: null,
  endDate: null,
  isActive,
})

describe('useFundAccess', () => {
  const flags = [true, false]
  const cases = flags.flatMap((active) =>
    flags.flatMap((create) =>
      flags.flatMap((update) => flags.map((del) => ({ active, create, update, del }))),
    ),
  )

  it.each(cases)(
    'active=$active create=$create update=$update delete=$del',
    ({ active, create, update, del }) => {
      Object.assign(perms, { create, update, delete: del })
      const access = useFundAccess(ref(committee(active)))
      expect(access.isCommitteeActive.value).toBe(active)
      expect(access.canCreateCollection.value).toBe(active && create)
      expect(access.canEditCollection.value).toBe(active && update)
      expect(access.canDeleteCollection.value).toBe(active && del)
    },
  )

  it('denies everything without a committee and reacts to status changes', () => {
    Object.assign(perms, { create: true, update: true, delete: true })
    const selected = ref<FundCollectionCommitteeDto | null>(null)
    const access = useFundAccess(selected)
    expect(access.canCreateCollection.value).toBe(false)
    selected.value = committee(true)
    expect(access.canDeleteCollection.value).toBe(true)
    selected.value = committee(false)
    expect(access.canEditCollection.value).toBe(false)
  })
})
