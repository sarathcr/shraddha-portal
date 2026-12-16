export type KnownModuleName =
  | 'Dashboard'
  | 'RolesAndAccess'
  | 'Events'
  | 'Committee'
  | 'Requests'
  | 'Approvals'
  | 'Finance'
  | 'BirthdayGifts'
  | 'Charity'
  | 'Tournaments'
  | 'Feedbacks'
  | 'MeetingMinutes'
  | 'Settings'

export type ModuleName = KnownModuleName | (string & {})

export type Permission = 'READ' | 'CREATE' | 'UPDATE' | 'DELETE' | 'APPROVEREJECT' | 'MANAGE'

export interface UserPermission {
  role: string
  module: ModuleName
  moduleId?: string
  parentModuleId?: number | null
  permissions: Permission[]
}
