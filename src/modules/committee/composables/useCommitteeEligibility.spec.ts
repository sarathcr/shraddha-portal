import { flushPromises } from '@vue/test-utils'
import { effectScope, ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  TOO_FEW_MEMBERS_MESSAGE,
  VERIFY_FAILED_MESSAGE,
  useCommitteeEligibility,
} from './useCommitteeEligibility'
import { fetchRoles, fetchUsers } from '../services/committee.services'
import { committeeEligibilityScenarios } from '@/mocks/fixtures/committeeEligibility.fixture'

vi.mock('../services/committee.services', () => ({ fetchRoles: vi.fn(), fetchUsers: vi.fn() }))

const ok = (data: unknown) => ({ succeeded: true, data }) as never
const serve = (name: 'all-met' | 'missing-role' | 'too-few-members' | 'both'): void => {
  vi.mocked(fetchRoles).mockResolvedValue(ok(committeeEligibilityScenarios[name].roles))
  vi.mocked(fetchUsers).mockResolvedValue(ok(committeeEligibilityScenarios[name].users))
}
const run = (canCreate = ref(true)) => effectScope().run(() => useCommitteeEligibility(canCreate))!
const MISSING = 'Committee cannot be created. Missing role(s): Treasurer.'

describe('useCommitteeEligibility', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    serve('all-met')
  })

  it('is not eligible and silent while a lookup is pending', async () => {
    vi.mocked(fetchUsers).mockReturnValue(new Promise(() => {}))
    const { isEligible, eligibilityMessages } = run()
    await flushPromises()
    expect(isEligible.value).toBe(false)
    expect(eligibilityMessages.value).toEqual([])
  })

  it.each([
    ['all-met', []],
    ['missing-role', [MISSING]],
    ['too-few-members', [TOO_FEW_MEMBERS_MESSAGE]],
    ['both', [MISSING, TOO_FEW_MEMBERS_MESSAGE]],
  ] as const)('evaluates %s', async (name, messages) => {
    serve(name)
    const { isEligible, eligibilityMessages } = run()
    await flushPromises()
    expect(eligibilityMessages.value).toEqual(messages)
    expect(isEligible.value).toBe(messages.length === 0)
  })

  it.each([
    ['roles error', () => vi.mocked(fetchRoles).mockRejectedValue(new Error('500'))],
    ['users error', () => vi.mocked(fetchUsers).mockRejectedValue(new Error('500'))],
    [
      'roles unsuccessful',
      () => vi.mocked(fetchRoles).mockResolvedValue({ succeeded: false } as never),
    ],
    [
      'users unsuccessful',
      () => vi.mocked(fetchUsers).mockResolvedValue({ succeeded: false } as never),
    ],
  ])('shows only the verification message on %s', async (_case, fail) => {
    fail()
    const { isEligible, eligibilityMessages } = run()
    await flushPromises()
    expect(eligibilityMessages.value).toEqual([VERIFY_FAILED_MESSAGE])
    expect(isEligible.value).toBe(false)
  })

  it('looks nothing up until create permission is held, then only once', async () => {
    const canCreate = ref(false)
    const { isEligible } = run(canCreate)
    expect(fetchRoles).not.toHaveBeenCalled()

    canCreate.value = true
    await flushPromises()
    expect(isEligible.value).toBe(true)

    canCreate.value = false
    await flushPromises()
    canCreate.value = true
    await flushPromises()
    expect(fetchRoles).toHaveBeenCalledTimes(1)
  })
})
