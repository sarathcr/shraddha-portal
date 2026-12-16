/**
 * Fixed backend module IDs (the `id` from `/modules`). Access checks match on these IDs only, so a
 * module renamed in the Modules screen keeps its access. These IDs must be the same in every
 * environment: when the backend adds or reseeds a module, update this list.
 */
export const MODULE_IDS = {
  Dashboard: '1',
  RolesAndAccess: '2',
  Events: '3',
  Committee: '4',
  Approvals: '5',
  Finance: '6',
  BirthdayEvents: '7',
  Feedbacks: '10',
  MeetingMinutes: '11',
  Requests: '12',
  FundGroups: '13',
  FundCollection: '14',
  EventTypes: '15',
  RequestTypes: '16',
  GeneralSettings: '17',
  Settings: '1002',
} as const

export type ModuleId = (typeof MODULE_IDS)[keyof typeof MODULE_IDS]
