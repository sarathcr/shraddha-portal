import { computed, ref, shallowRef } from 'vue'
import type { ApproverUser } from '@/modules/request-management/types/request.types'

/**
 * Backs the development-only "Logged In As" switcher. The environment check stays inline at the
 * dynamic import so production builds drop the import, and with it every request fixture.
 */
export function useMockApproverSwitcher(onChange: () => void) {
  const mockApproverUsers = shallowRef<ApproverUser[]>([])
  const selected = ref<ApproverUser | null>(null)
  let applyCaller: ((user: ApproverUser) => void) | null = null
  let originals: ApproverUser[] = []

  const loadSwitcher = async (): Promise<void> => {
    if (import.meta.env.DEV && import.meta.env.VITE_USE_MOCK_API === 'true') {
      const mock = await import('@/mocks/fixtures/request.fixture')
      applyCaller = mock.setSimulatedCaller
      originals = mock.mockApproverUsers
      // The Treasurer is labelled for the switcher only; the caller keeps the real name
      mockApproverUsers.value = originals.map((u) =>
        u.userId === mock.MOCK_TREASURER_USER_ID ? { ...u, name: `${u.name} (Treasurer)` } : u,
      )
      const caller = mock.getSimulatedApprover()
      selected.value =
        mockApproverUsers.value.find((u) => u.userId === caller.userId) ??
        mockApproverUsers.value[0] ??
        null
    }
  }

  const currentApprover = computed<ApproverUser | null>({
    get: () => selected.value,
    set: (user) => {
      selected.value = user
      if (user) applyCaller?.(originals.find((u) => u.userId === user.userId) ?? user)
      onChange()
    },
  })

  return {
    mockApproverUsers,
    currentApprover,
    showRoleSwitcher: computed(() => mockApproverUsers.value.length > 0),
    loadSwitcher,
  }
}
