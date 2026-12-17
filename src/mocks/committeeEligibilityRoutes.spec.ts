import { afterEach, describe, expect, it } from 'vitest'
import { matchMockRoute } from './mockRegistry'
import { COMMITTEE_ELIGIBILITY_SCENARIO_KEY } from './committeeEligibilityRoutes'
import {
  committeeEligibilityScenarios,
  type CommitteeEligibilityScenario,
} from './fixtures/committeeEligibility.fixture'
import { mockUserManagementUsers } from './fixtures/userManagement.fixture'
import {
  filterAllowedCommitteeUsers,
  getMissingRequiredRoleNames,
} from '@/modules/committee/utils/committeeFormHelpers'

const ROLES = '/authorization/Roles/pagination'
const USERS = '/authorization/users/pagination'
const select = (name: string): void =>
  localStorage.setItem(COMMITTEE_ELIGIBILITY_SCENARIO_KEY, name)

describe('committee eligibility mock scenarios', () => {
  afterEach(() => localStorage.clear())

  it.each([
    ['all-met', [], 4],
    ['missing-role', ['Treasurer'], 4],
    ['too-few-members', [], 3],
    ['both', ['Treasurer'], 3],
  ] as const)('serves %s with the intended roles and eligible count', (name, missing, count) => {
    select(name)
    const scenario = committeeEligibilityScenarios[name as CommitteeEligibilityScenario]!
    expect(matchMockRoute(ROLES, 'POST')).toMatchObject({
      status: 200,
      data: { data: scenario.roles },
    })
    expect(matchMockRoute(USERS, 'POST')).toMatchObject({
      status: 200,
      data: { data: scenario.users },
    })
    const labels = scenario.roles.map((role) => ({ label: role.roleName }))
    expect(getMissingRequiredRoleNames(labels)).toEqual(missing)
    expect(filterAllowedCommitteeUsers(scenario.users as never)).toHaveLength(count)
  })

  it('serves an error status for the lookup failure scenario', () => {
    select('lookup-failure')
    expect(matchMockRoute(ROLES, 'POST')).toMatchObject({ status: 500 })
    expect(matchMockRoute(USERS, 'POST')).toMatchObject({ status: 500 })
  })

  it('serves every required role when no scenario is selected', () => {
    expect(matchMockRoute(ROLES, 'POST')).toMatchObject({
      status: 200,
      data: { data: committeeEligibilityScenarios['all-met'].roles },
    })
  })

  it.each(['', 'unknown'])('leaves the user list mock unchanged for "%s"', (name) => {
    if (name) select(name)
    expect(matchMockRoute(USERS, 'POST')).toMatchObject({
      data: expect.arrayContaining([mockUserManagementUsers[0]]),
    })
  })
})
