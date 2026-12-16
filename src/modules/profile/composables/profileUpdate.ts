import { formatDateForAPI } from '@/shared/utils/dateUtils'
import type { UpdateProfilePayload, UserResponseDto } from '../services/profileService'
import { toCanonicalDate } from './profileState'

export interface ProfileEdits {
  name: string
  phone: string
  dob: Date | null
  joinedDate: Date | null
}

/**
 * An emptied picker sends an empty joining date. A saved value that cannot be read never reached the
 * picker, so it is sent back as it is rather than treated as removed.
 */
const joinedDateToSend = (edited: Date | null, saved: string | null | undefined): string =>
  formatDateForAPI(edited) || (saved && !toCanonicalDate(saved) ? saved : '')

const toTeamId = (teamId: string | null | undefined): number | undefined =>
  teamId && Number.isFinite(Number(teamId)) ? Number(teamId) : undefined

/**
 * The user update request: the four edited fields over the loaded user. Attributes the user cannot
 * edit here are sent as loaded and left out when absent, never replaced by defaults.
 */
export const buildProfileUpdate = (
  user: UserResponseDto,
  edits: ProfileEdits,
): UpdateProfilePayload => ({
  name: edits.name.trim(),
  // Required by the dialog, so it is always picked by the time it gets here
  dob: formatDateForAPI(edits.dob),
  joinedDate: joinedDateToSend(edits.joinedDate, user.joinedDate),
  phoneNumber: edits.phone.trim(),
  employeeId: user.employeeId,
  email: user.email,
  designation: user.designation ?? undefined,
  teamId: toTeamId(user.teamId),
  roles: user.roles?.map((role) => role.roleId),
  isActive: user.isActive,
})
