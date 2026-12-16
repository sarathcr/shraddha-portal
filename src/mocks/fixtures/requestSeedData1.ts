import type {
  ApiHistoryAction,
  ApiRequestStatus,
  ApiStageStatus,
  CancellationRequestDto,
} from '@/modules/request-management/types/request.api.types'
import type { ApproverUser } from '@/modules/request-management/types/request.types'

/** A stage as the backend stores it. `isCurrent` is derived when the DTO is built. */
export interface MockStageRecord {
  stageOrder: number
  stageName: string
  approverUserId: number
  approverName: string
  approverEmail: string
  status: ApiStageStatus
  actionDate: string | null
  actionMessage: string | null
}

export interface MockHistoryRecord {
  id: number
  stageOrder: number
  stageName: string
  performedByUserId: number
  performedByName: string
  performedByEmail: string
  action: ApiHistoryAction
  message: string | null
  actionDate: string
  performedByRoles: { id: number; roleName: string }[] | null
}

/** Mirrors the concern columns added to `ApprovalRequests` (design Decision 2). */
export interface MockConcernRecord {
  recipientUserId: number
  targetIsRequester: boolean
  raisedByStageOrder: number
}

/** What a Fund Transfer request stores about its transfer; the rest is read live */
export interface MockFundTransferLink {
  transferId: string
  collectionKind?: 'monthly' | 'voluntary'
  /** `November 2026`, or the voluntary contribution's name */
  collectionLabel?: string
  committeeYear?: string
}

export interface MockApprovalRecord {
  id: number
  title: string
  description: string
  requestTypeId: number
  venue?: string
  startDate?: string
  endDate?: string
  startTime?: string
  endTime?: string
  status: ApiRequestStatus
  currentStageOrder: number
  createdByUserId: number
  createdByName: string
  createdByEmail: string
  createdAt: string
  completedAt: string | null
  concern: MockConcernRecord | null
  /** The latest cancellation request; absent in records saved before they existed */
  cancellation?: CancellationRequestDto | null
  stages: MockStageRecord[]
  history: MockHistoryRecord[]
  /** Set on a Fund Transfer request raised from Fund Collection */
  fundTransfer?: MockFundTransferLink | null
}

export const mockApproverUsers: ApproverUser[] = [
  {
    userId: 12,
    name: 'Committee President',
    email: 'president@shraddha.org',
    department: 'Committee President',
  },
  { userId: 13, name: 'HR Manager', email: 'hr@shraddha.org', department: 'Human Resources' },
  {
    userId: 14,
    name: 'Department Manager',
    email: 'manager@shraddha.org',
    department: 'Engineering',
  },
  { userId: 15, name: 'Finance Controller', email: 'finance@shraddha.org', department: 'Finance' },
  {
    userId: 16,
    name: 'Executive Director',
    email: 'director@shraddha.org',
    department: 'Executive',
  },
  {
    userId: 17,
    name: 'Operations Head',
    email: 'operations@shraddha.org',
    department: 'Operations',
  },
]

/** The committee's Treasurer in mock mode: the Finance Controller approver */
export const MOCK_TREASURER_USER_ID = 15

export const mockRequester = { userId: 101, name: 'Alex Morgan', email: 'user@shraddha.org' }

const userByEmail = (prefix: string): ApproverUser =>
  mockApproverUsers.find((u) => u.email.startsWith(`${prefix}@`)) as ApproverUser

/** An active request type without event logistics, which the seeded requests use. */
export const SEED_REQUEST_TYPE_ID = 2

export const seedStage = (
  stageOrder: number,
  stageName: string,
  approver: 'president' | 'hr' | 'manager' | 'finance' | 'director',
  status: ApiStageStatus = 'Pending',
  actionDate: string | null = null,
  actionMessage: string | null = null,
): MockStageRecord => {
  const user = userByEmail(approver)
  return {
    stageOrder,
    stageName,
    approverUserId: user.userId,
    approverName: user.name,
    approverEmail: user.email,
    status,
    actionDate,
    actionMessage,
  }
}

export const seedSubmitted = (
  id: number,
  message: string,
  actionDate: string,
): MockHistoryRecord => ({
  id,
  stageOrder: 1,
  stageName: 'Submission',
  performedByUserId: mockRequester.userId,
  performedByName: mockRequester.name,
  performedByEmail: mockRequester.email,
  action: 'Submitted',
  message,
  actionDate,
  performedByRoles: [
    { id: 19, roleName: 'Normal User' },
    { id: 7, roleName: 'Super Admin' },
  ],
})

/** History entry written by the approver of `stage`, using that stage's message and date. */
export const seedStageEvent = (
  id: number,
  stage: MockStageRecord,
  action: ApiHistoryAction,
): MockHistoryRecord => ({
  id,
  stageOrder: stage.stageOrder,
  stageName: stage.stageName,
  performedByUserId: stage.approverUserId,
  performedByName: stage.approverName,
  performedByEmail: stage.approverEmail,
  action,
  message: stage.actionMessage,
  actionDate: stage.actionDate ?? '',
  performedByRoles: [{ id: 5, roleName: stage.stageName }],
})

const requesterFields = {
  requestTypeId: SEED_REQUEST_TYPE_ID,
  createdByUserId: mockRequester.userId,
  createdByName: mockRequester.name,
  createdByEmail: mockRequester.email,
}

const stage102President = seedStage(
  1,
  'Committee President',
  'president',
  'Approved',
  '2026-10-19T10:00:00.000Z',
  'Approved for Q4 hardware refresh cycle.',
)
const stage103President = seedStage(
  1,
  'Committee President',
  'president',
  'Approved',
  '2026-10-21T09:00:00.000Z',
  'Noble cause, approved from committee funds.',
)
const stage103Hr = seedStage(
  2,
  'HR Review',
  'hr',
  'Approved',
  '2026-10-22T11:30:00.000Z',
  'Volunteer participation confirmed.',
)

/** Seeded states: waiting at Stage 1, Stage 2 and Stage 3. */
export const initialRequestsPart1: MockApprovalRecord[] = [
  {
    ...requesterFields,
    id: 101,
    title: 'Annual Cultural Fest Budget Approval',
    description:
      '<p>Requesting sanction for <strong>Shraddha Utsav 2026</strong> staging, audio systems, and catering.</p><ul><li>Sound &amp; Light: $1,200</li><li>Venue decorations: $800</li><li>Refreshments: $1,500</li></ul>',
    createdAt: '2026-10-15T09:30:00.000Z',
    completedAt: null,
    status: 'Pending',
    currentStageOrder: 1,
    concern: null,
    stages: [
      seedStage(1, 'Committee President', 'president'),
      seedStage(2, 'HR Review', 'hr'),
      seedStage(3, 'Finance Clearance', 'finance'),
    ],
    history: [
      seedSubmitted(
        1011,
        'Initial budget submission for Shraddha Utsav 2026',
        '2026-10-15T09:30:00.000Z',
      ),
    ],
  },
  {
    ...requesterFields,
    id: 102,
    title: 'Q4 Engineering Laptop Hardware Refresh',
    description:
      '<p>Provisioning 12 high-performance developer workstations for the upcoming backend microservices initiative.</p>',
    createdAt: '2026-10-18T11:00:00.000Z',
    completedAt: null,
    status: 'Pending',
    currentStageOrder: 2,
    concern: null,
    stages: [
      stage102President,
      seedStage(2, 'HR Approval', 'hr'),
      seedStage(3, 'Department Manager', 'manager'),
    ],
    history: [
      seedSubmitted(1021, 'Submitted for hardware refresh.', '2026-10-18T11:00:00.000Z'),
      seedStageEvent(1022, stage102President, 'Approved'),
    ],
  },
  {
    ...requesterFields,
    id: 103,
    title: 'Community Outreach & Medical Camp Sponsorship',
    description:
      '<p>Free health checkup camp and medicine distribution planned across three rural communities in November.</p>',
    createdAt: '2026-10-20T14:15:00.000Z',
    completedAt: null,
    status: 'Pending',
    currentStageOrder: 3,
    concern: null,
    stages: [stage103President, stage103Hr, seedStage(3, 'Department Manager', 'manager')],
    history: [
      seedSubmitted(1031, 'Proposal submitted for approval.', '2026-10-20T14:15:00.000Z'),
      seedStageEvent(1032, stage103President, 'Approved'),
      seedStageEvent(1033, stage103Hr, 'Approved'),
    ],
  },
]
