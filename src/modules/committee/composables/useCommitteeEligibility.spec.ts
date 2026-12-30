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
const MISSING = 'Committee cannot be created since the Treasurer role is missing.'
const BOTH = `${MISSING} At least 4 eligible members are also required.`

describe('useCommitteeEligibility', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    serve('all-met')
  })

  it('does not count the Super Admin towards the four members', async () => {
    const { users } = committeeEligibilityScenarios['too-few-members']
    vi.mocked(fetchUsers).mockResolvedValue(
      ok([...users, { id: '1', name: 'Super Admin', roles: [] }]),
    )
    const { isEligible, eligibilityMessage } = run()
    await flushPromises()
    expect(isEligible.value).toBe(false)
    expect(eligibilityMessage.value).toBe(TOO_FEW_MEMBERS_MESSAGE)
  })

  it('is not eligible and silent while a lookup is pending', async () => {
    vi.mocked(fetchUsers).mockReturnValue(new Promise(() => {}))
    const { isEligible, eligibilityMessage } = run()
    await flushPromises()
    expect(isEligible.value).toBe(false)
    expect(eligibilityMessage.value).toBe('')
  })

  it.each([
    ['all-met', ''],
    ['missing-role', MISSING],
    ['too-few-members', TOO_FEW_MEMBERS_MESSAGE],
    ['both', BOTH],
  ] as const)('evaluates %s', async (name, message) => {
    serve(name)
    const { isEligible, eligibilityMessage } = run()
    await flushPromises()
    expect(eligibilityMessage.value).toBe(message)
    expect(isEligible.value).toBe(message === '')
  })

  it.each([
    [['President', 'Secretary', 'Treasurer'], ''],
    [['President', 'Secretary'], MISSING],
    [
      ['President'],
      'Committee cannot be created since the Secretary and Treasurer roles are missing.',
    ],
    [
      [],
      'Committee cannot be created since the President, Secretary and Treasurer roles are missing.',
    ],
  ])('does not check the executive role when only %j exist', async (names, message) => {
    const roles = names.map((roleName) => ({ id: roleName, roleName }))
    vi.mocked(fetchRoles).mockResolvedValue(ok(roles))
    const { isEligible, eligibilityMessage } = run()
    await flushPromises()
    expect(eligibilityMessage.value).toBe(message)
    expect(isEligible.value).toBe(message === '')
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
    const { isEligible, eligibilityMessage } = run()
    await flushPromises()
    expect(eligibilityMessage.value).toBe(VERIFY_FAILED_MESSAGE)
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
