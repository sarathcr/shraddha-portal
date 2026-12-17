import type { MockRoute } from './mockRegistry'
import { isMethod, jsonResponse, pathOf } from './mockRouteUtils'
import {
  committeeEligibilityScenarios,
  type CommitteeEligibilityScenario,
} from './fixtures/committeeEligibility.fixture'

/** Set this `localStorage` key to a scenario name, then refresh the Committee page */
export const COMMITTEE_ELIGIBILITY_SCENARIO_KEY = 'mockCommitteeEligibility'

const selectedScenario = (): CommitteeEligibilityScenario | null => {
  const value = globalThis.localStorage?.getItem(COMMITTEE_ELIGIBILITY_SCENARIO_KEY)
  return value && Object.keys(committeeEligibilityScenarios).includes(value)
    ? (value as CommitteeEligibilityScenario)
    : null
}

/** A selected scenario's list, or its error status */
const serve = (name: CommitteeEligibilityScenario, list: 'roles' | 'users') => {
  const scenario = committeeEligibilityScenarios[name]
  return scenario
    ? jsonResponse(200, { succeeded: true, data: scenario[list] })
    : jsonResponse(500, { message: 'Mock lookup failure.' })
}

const isList = (url: string, method: string | undefined, path: RegExp): boolean =>
  isMethod(method, 'POST') && path.test(pathOf(url))

export const committeeEligibilityRoutes: MockRoute[] = [
  {
    // Always mocked: an unmocked call reaches the real API, which rejects the mock token
    pathMatcher: (url, method) => isList(url, method, /\/authorization\/roles\/pagination\/?$/i),
    handler: () => serve(selectedScenario() ?? 'all-met', 'roles'),
  },
  {
    // Only while a scenario is selected, so the default user list mock is otherwise untouched
    pathMatcher: (url, method) =>
      isList(url, method, /\/authorization\/users\/pagination\/?$/i) && selectedScenario() !== null,
    handler: () => serve(selectedScenario()!, 'users'),
  },
]
