import type { ApiResponse } from '@/shared/types'
import type { Committee, CommitteeUser } from '@/modules/committee/types/committee.types'

const member = (n: number, name: string, role?: string): CommitteeUser => ({
  id: `user-${n}`,
  userId: `user-${n}`,
  userName: name,
  name,
  roles: role ? [{ role, roleId: `role-${role.toLowerCase()}` }] : [],
})

const core = [
  member(1, 'Arun Kumar', 'President'),
  member(2, 'Meera Nair', 'Secretary'),
  member(3, 'Rahul Menon', 'Treasurer'),
]
const executive = [
  member(4, 'Sneha Pillai', 'Executive Member'),
  member(5, 'Vishnu Das', 'Executive Member'),
  member(6, 'Anjali Raj'),
]

// Deliberately not in newest-first order; the client orders the list. 2027 is upcoming.
export const mockCommittees: Committee[] = [2024, 2026, 2023, 2027, 2025].map((year, i) => ({
  id: `committee-${year}`,
  year: `${year}-${year + 1}`,
  startDate: `${year}-04-01`,
  endDate: `${year + 1}-03-31`,
  coreMembers: core.slice(0, 2 + (i % 2)),
  executiveMembers: executive.slice(0, 1 + (i % 3)),
  isActive: year === 2026,
}))

export const mockCommitteeResponse: ApiResponse<Committee[]> = {
  succeeded: true,
  data: mockCommittees,
  message: '',
  errors: null,
  pageNumber: 1,
  pageSize: 1000,
  totalRecords: mockCommittees.length,
  totalPages: 1,
}
