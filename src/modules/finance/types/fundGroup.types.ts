/** Finance › Fund Group: global master data, not tied to a committee */

export interface FundCollectionUser {
  id: string
  name: string
  email: string
  /** The API currently returns null */
  role?: string | null
  /** The fund group the user belongs to; a user belongs to at most one. Absent means unassigned */
  fundGroupId?: string | null
}

export interface FundGroupDto {
  id: string
  /** Required, trimmed, max 100, unique (case-insensitive) */
  name: string
  /** Optional, max 500 */
  description: string
  /** User ids, at least 1 */
  selectedUsers: string[]
  /** Required; one of `selectedUsers` */
  coordinatorId: string
}

export type FundGroupFormPayload = Omit<FundGroupDto, 'id'> & { id?: string }

export interface FundGroupDetailDto extends FundGroupDto {
  /** Resolved `selectedUsers`, in selection order */
  members: FundCollectionUser[]
  coordinator: FundCollectionUser
}

export interface ApiErrorDto {
  message: string
  /** Field name → messages */
  errors?: Record<string, string[]>
}
