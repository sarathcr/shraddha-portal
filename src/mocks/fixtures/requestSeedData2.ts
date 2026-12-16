import {
  mockApproverUsers,
  mockRequester,
  seedStage,
  seedStageEvent,
  seedSubmitted,
  type MockApprovalRecord,
  SEED_REQUEST_TYPE_ID,
} from './requestSeedData1'

const requesterFields = {
  requestTypeId: SEED_REQUEST_TYPE_ID,
  createdByUserId: mockRequester.userId,
  createdByName: mockRequester.name,
  createdByEmail: mockRequester.email,
}

const president104 = seedStage(
  1,
  'Committee President',
  'president',
  'Approved',
  '2026-10-22T10:00:00.000Z',
  'Initial endorsement granted.',
)
const hr104 = seedStage(
  2,
  'HR Review',
  'hr',
  'ConcernRaised',
  '2026-10-23T14:30:00.000Z',
  'Employee attendance policy requires manager endorsement first.',
)

const president105 = seedStage(
  1,
  'Committee President',
  'president',
  'Approved',
  '2026-10-11T09:00:00.000Z',
  'Immediate approval for emergency relief.',
)
const hr105 = seedStage(
  2,
  'HR Review',
  'hr',
  'Approved',
  '2026-10-11T11:00:00.000Z',
  'Verified with committee charter.',
)
const finance105 = seedStage(
  3,
  'Finance Controller',
  'finance',
  'Approved',
  '2026-10-12T14:00:00.000Z',
  'Disbursement executed.',
)

const president106 = seedStage(
  1,
  'Committee President',
  'president',
  'Approved',
  '2026-10-13T10:00:00.000Z',
  'Proceed to HR review.',
)
const hr106 = seedStage(
  2,
  'HR Review',
  'hr',
  'Cancelled',
  '2026-10-14T15:00:00.000Z',
  'Company-wide travel freeze in effect for Q4.',
)

const president109 = seedStage(
  1,
  'Committee President',
  'president',
  'Approved',
  '2026-10-27T10:00:00.000Z',
  'Endorsed for finance review.',
)
const finance109 = seedStage(2, 'Finance Clearance', 'finance')
const cancelReason109 = '<p>The sponsor withdrew their support for this event.</p>'

/** Awaiting the requester: Finance has asked to cancel and the workflow is paused. */
const awaitingCancellationReview: MockApprovalRecord = {
  ...requesterFields,
  id: 109,
  title: 'Founders Day Celebration Arrangements',
  description: '<p>Stage, refreshments and mementos for the annual Founders Day gathering.</p>',
  createdAt: '2026-10-26T09:00:00.000Z',
  completedAt: null,
  status: 'Pending',
  currentStageOrder: 2,
  concern: null,
  cancellation: {
    id: 1,
    status: 'Pending',
    stageOrder: finance109.stageOrder,
    stageName: finance109.stageName,
    requestedByUserId: finance109.approverUserId,
    requestedByName: finance109.approverName,
    requestedByEmail: finance109.approverEmail,
    reason: cancelReason109,
    requestedAt: '2026-10-28T11:00:00.000Z',
    reviewerUserId: mockRequester.userId,
    reviewerName: mockRequester.name,
    reviewerEmail: mockRequester.email,
    reviewComment: null,
    reviewedAt: null,
  },
  stages: [president109, finance109],
  history: [
    seedSubmitted(1091, 'Founders Day proposal submitted.', '2026-10-26T09:00:00.000Z'),
    seedStageEvent(1092, president109, 'Approved'),
    seedStageEvent(
      1093,
      { ...finance109, actionDate: '2026-10-28T11:00:00.000Z', actionMessage: cancelReason109 },
      'CancellationRequested',
    ),
  ],
}

/** Untouched at Stage 1, so the whole cancellation flow can be tried from the start. */
const readyToCancel: MockApprovalRecord = {
  ...requesterFields,
  id: 110,
  title: 'Cancellation Flow Test: Team Offsite Booking',
  description: '<p>Venue and transport booking for the annual team offsite.</p>',
  createdAt: '2026-11-25T09:00:00.000Z',
  completedAt: null,
  status: 'Pending',
  currentStageOrder: 1,
  concern: null,
  stages: [seedStage(1, 'Committee President', 'president'), seedStage(2, 'HR Review', 'hr')],
  history: [seedSubmitted(1101, 'Offsite booking submitted.', '2026-11-25T09:00:00.000Z')],
}

/**
 * Seeded states: concern routed back to Stage 1, fully approved, cancelled, and awaiting a
 * cancellation review.
 */
export const initialRequestsPart2: MockApprovalRecord[] = [
  {
    ...requesterFields,
    id: 104,
    title: 'Inter-Corporate Badminton Championship Sponsorship',
    description:
      '<p>Registration fee and team uniforms for 16 Shraddha employee participants in the city tech tournament.</p>',
    createdAt: '2026-10-22T08:45:00.000Z',
    completedAt: null,
    status: 'ConcernRaised',
    currentStageOrder: 1,
    concern: {
      recipientUserId: mockApproverUsers[0]!.userId,
      targetIsRequester: false,
      raisedByStageOrder: 2,
    },
    stages: [president104, hr104],
    history: [
      seedSubmitted(1041, 'Team registration sponsorship request.', '2026-10-22T08:45:00.000Z'),
      seedStageEvent(1042, president104, 'Approved'),
      seedStageEvent(1043, hr104, 'ConcernRaised'),
    ],
  },
  {
    ...requesterFields,
    id: 105,
    title: 'Disaster Relief Fund Contribution',
    description:
      '<p>Emergency contribution towards regional flood rehabilitation and supply kits.</p>',
    createdAt: '2026-10-10T16:00:00.000Z',
    completedAt: '2026-10-12T14:00:00.000Z',
    status: 'Approved',
    currentStageOrder: 3,
    concern: null,
    stages: [president105, hr105, finance105],
    history: [
      seedSubmitted(1051, 'Relief funding submitted.', '2026-10-10T16:00:00.000Z'),
      seedStageEvent(1052, president105, 'Approved'),
      seedStageEvent(1053, hr105, 'Approved'),
      seedStageEvent(1054, finance105, 'Approved'),
    ],
  },
  {
    ...requesterFields,
    id: 106,
    title: 'Annual International Conference Trip for 5 Delegates',
    description:
      '<p>Travel, accommodation, and conference passes for European Technology Summit 2026.</p>',
    createdAt: '2026-10-12T13:20:00.000Z',
    completedAt: '2026-10-14T15:00:00.000Z',
    status: 'Cancelled',
    currentStageOrder: 2,
    concern: null,
    stages: [president106, hr106, seedStage(3, 'Executive Director', 'director')],
    history: [
      seedSubmitted(1061, 'Conference proposal submitted.', '2026-10-12T13:20:00.000Z'),
      seedStageEvent(1062, president106, 'Approved'),
      seedStageEvent(1063, hr106, 'Cancelled'),
    ],
  },
  // Card edge cases: long content that must clamp, and an empty description
  {
    ...requesterFields,
    id: 107,
    title:
      'Comprehensive Multi-Department Infrastructure Modernisation Programme Including Network Upgrades, Workstation Replacement, Conference Room Audio-Visual Systems and Accessibility Improvements Across All Floors',
    description: `<p>${'This programme replaces ageing network switches, upgrades every workstation to the current standard build, installs new audio-visual systems in all conference rooms, and adds ramps, tactile signage and hearing loops on every floor. '.repeat(3).trim()}</p>`,
    createdAt: '2026-10-24T08:15:00.000Z',
    completedAt: null,
    status: 'Pending',
    currentStageOrder: 1,
    concern: null,
    stages: [
      seedStage(1, 'Committee President', 'president'),
      seedStage(2, 'Finance Clearance', 'finance'),
    ],
    history: [
      seedSubmitted(1071, 'Infrastructure programme submitted.', '2026-10-24T08:15:00.000Z'),
    ],
  },
  {
    ...requesterFields,
    id: 108,
    title: 'Library Book Donation Drive',
    description: '',
    createdAt: '2026-10-25T12:00:00.000Z',
    completedAt: null,
    status: 'Pending',
    currentStageOrder: 1,
    concern: null,
    stages: [seedStage(1, 'Committee President', 'president')],
    history: [seedSubmitted(1081, 'Donation drive submitted.', '2026-10-25T12:00:00.000Z')],
  },
  awaitingCancellationReview,
  readyToCancel,
]
