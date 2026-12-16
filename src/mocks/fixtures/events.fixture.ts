export interface MockCommitteeOption {
  id: string
  name: string
  isActive?: boolean
}

export interface MockEventRecord {
  id: string
  name: string
  description: string
  committeeId: string
  eventTypeId: string
  time: string
  venue: string
  imageUrl?: string
  startDate: string
  endDate: string
  status: 'Pending' | 'Scheduled' | 'Postponed' | 'Cancelled' | 'Ongoing' | 'Completed'
  requestId?: string
  requestName?: string
}

export const mockCommitteeList: MockCommitteeOption[] = [
  { id: 'committee-1', name: 'Adhyayan Committee', isActive: true },
  { id: 'committee-2', name: 'Seva Coordination', isActive: false },
  { id: 'committee-3', name: 'Community Outreach', isActive: false },
  { id: 'committee-4', name: 'Youth Engagement', isActive: false },
]

export const mockEventList: MockEventRecord[] = [
  {
    id: 'evt-1001',
    name: 'Diwali Community Celebration',
    description: 'Festival gathering for volunteers and families.',
    committeeId: 'committee-1',
    eventTypeId: 'event-type-1',
    time: '09:00 AM - 05:00 PM',
    venue: 'Community Hall, Jaipur',
    imageUrl:
      'https://images.unsplash.com/photo-1545239351-1141bd82e8a6?auto=format&fit=crop&w=1200&q=80',
    startDate: '2026-01-11T09:00:00.000Z',
    endDate: '2026-01-11T17:00:00.000Z',
    status: 'Scheduled',
    requestId: 'req-5001',
    requestName: 'Diwali Celebration Supplies',
  },
  {
    id: 'evt-1002',
    name: 'Annual Health Camp',
    description: 'Free health screening and awareness drive.',
    committeeId: 'committee-2',
    eventTypeId: 'event-type-2',
    time: '08:30 AM - 02:00 PM',
    venue: 'Nagar Parishad Grounds',
    imageUrl:
      'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=1200&q=80',
    startDate: '2026-02-05T08:30:00.000Z',
    endDate: '2026-02-05T14:00:00.000Z',
    status: 'Ongoing',
    requestId: 'request-1001',
    requestName: 'Annual Health Camp Request',
  },
  {
    id: 'evt-1003',
    name: 'Volunteer Training Program',
    description: 'Hands-on onboarding for new volunteers.',
    committeeId: 'committee-3',
    eventTypeId: 'event-type-3',
    time: '10:00 AM - 04:00 PM',
    venue: 'Training Center, Sector 12',
    imageUrl:
      'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80',
    startDate: '2026-02-15T10:00:00.000Z',
    endDate: '2026-02-16T15:00:00.000Z',
    status: 'Pending',
    requestId: 'req-5003',
    requestName: 'Volunteer Program Approval',
  },
  {
    id: 'evt-1004',
    name: 'Women Leadership Meetup',
    description: 'Roundtable discussion and mentorship session.',
    committeeId: 'committee-2',
    eventTypeId: 'event-type-1',
    time: '12:00 PM - 06:00 PM',
    venue: 'Riverside Conference Hall',
    imageUrl:
      'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80',
    startDate: '2026-01-22T12:00:00.000Z',
    endDate: '2026-01-22T18:00:00.000Z',
    status: 'Completed',
    requestId: 'req-5004',
    requestName: 'Women Meetup Resources',
  },
  {
    id: 'evt-1005',
    name: 'Flood Relief Donation Drive',
    description: 'Emergency support distribution and donor outreach.',
    committeeId: 'committee-1',
    eventTypeId: 'event-type-4',
    time: '09:30 AM - 05:30 PM',
    venue: 'Relief Distribution Center',
    imageUrl:
      'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1200&q=80',
    startDate: '2026-03-01T09:00:00.000Z',
    endDate: '2026-03-05T17:00:00.000Z',
    status: 'Scheduled',
    requestId: 'req-5005',
    requestName: 'Flood Relief Supplies',
  },
  {
    id: 'evt-1006',
    name: 'Senior Citizen Outreach',
    description: 'Support and resource distribution for elders.',
    committeeId: 'committee-4',
    eventTypeId: 'event-type-2',
    time: '11:00 AM - 03:00 PM',
    venue: 'Old Age Center, Block C',
    imageUrl:
      'https://images.unsplash.com/photo-1556157382-97eda2d62296?auto=format&fit=crop&w=1200&q=80',
    startDate: '2026-03-18T11:00:00.000Z',
    endDate: '2026-03-18T15:00:00.000Z',
    status: 'Cancelled',
    requestId: 'req-5006',
    requestName: 'Senior Outreach Program',
  },
]

export const mockEventTypes = [
  {
    id: 'event-type-1',
    eventTypeName: 'Community Event',
    description: 'Request-backed event driven by an approved request.',
    isApproved: true,
    isCustom: false,
  },
  {
    id: 'event-type-2',
    eventTypeName: 'Training Session',
    description: 'Approved request-backed training activity.',
    isApproved: true,
    isCustom: false,
  },
  {
    id: 'event-type-3',
    eventTypeName: 'Custom Event',
    description: 'Custom event scheduled without request binding.',
    isApproved: true,
    isCustom: true,
  },
  {
    id: 'event-type-4',
    eventTypeName: 'Custom Event',
    description: 'Custom field for emergency or ad-hoc response events.',
    isApproved: true,
    isCustom: true,
  },
]
