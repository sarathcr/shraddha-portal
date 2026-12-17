/**
 * Committee creation eligibility scenarios for mock mode.
 *
 * PLACEHOLDER DATA: invented, not taken from the database. Replace `roles` and `users` with the
 * anonymised export (tasks 1.1 and 1.2 of change 487433-committee-changes).
 */
const roles = [
  { id: 'role-president', roleName: 'President' },
  { id: 'role-secretary', roleName: 'Secretary' },
  { id: 'role-treasurer', roleName: 'Treasurer' },
  { id: 'role-executive', roleName: 'ExecutiveCommitteeMember' },
  { id: 'role-director', roleName: 'Director' },
  { id: 'role-normal', roleName: 'Normal User' },
]

const user = (n: number, roleName: string, roleId: string) => ({
  id: `eligibility-user-${n}`,
  name: `Test User ${n}`,
  roles: [{ role: roleName, roleId }],
})

const eligibleUsers = [1, 2, 3, 4].map((n) => user(n, 'Normal User', 'role-normal'))
const excludedUser = user(5, 'Director', 'role-director')
const users = [...eligibleUsers, excludedUser]
const fewUsers = [...eligibleUsers.slice(0, 3), excludedUser]
const withoutTreasurer = roles.filter((role) => role.id !== 'role-treasurer')

export const committeeEligibilityScenarios = {
  'all-met': { roles, users },
  'missing-role': { roles: withoutTreasurer, users },
  'too-few-members': { roles, users: fewUsers },
  both: { roles: withoutTreasurer, users: fewUsers },
  'lookup-failure': null,
}

export type CommitteeEligibilityScenario = keyof typeof committeeEligibilityScenarios
