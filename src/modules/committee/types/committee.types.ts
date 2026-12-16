import type { RowData } from '@/shared/types/baseTable.model'

export interface Committee extends RowData {
  id: string
  year: string
  startDate?: string | null
  endDate?: string | null
  coreMembers: CommitteeUser[]
  executiveMembers: CommitteeUser[]
  isActive: boolean
}
export interface CommitteeMember {
  userId: string
  roleId: number
  name: string
}

export interface CommitteeStringMembers {
  coreMembers: string
  executiveMembers: string
}

export interface CommitteeCard {
  title: string
  icon: string
  colorClasses: {
    bg: string
    text: string
  }
  countValue: number
  countLabel: string
}
export interface CommitteeDashboard {
  id: string
  year: string
  finance: {
    balance: number
    graph: {
      labels: string[]
      values: number[]
    }
  }
  moms: Mom[]
  birthdayGift: {
    year: number
    list: {
      month: string
      totalCelebrated: number
    }[]
  }
  tournaments: {
    completed: number
    list: Tournament[]
  }
  events: {
    year: number
    totalEvents: number
    eventsList: {
      name: string
      date: string
    }[]
  }
  charity: {
    count: number
    latest: string
    activities: {
      date: string
      title: string
    }[]
  }
  members: {
    total: number
    newThisYear: number
    active: number
  }
}
export interface Tournament {
  name: string
  startDate: string
  endDate: string
}

export interface Mom {
  date: string
  pdfUrl: string
}

export interface Members {
  id: string
  name: string
  designation: string
  email: string
}

export interface CommitteeRole {
  id: string
  roleName: string
}

export interface CommitteeUser {
  id?: string
  userId: string
  userName?: string
  name?: string
  value?: string
  roleId?: string
  role?: string
  email?: string
  roles?: {
    role: string
    roleId: string
  }[]
}
export interface CommitteeFormData {
  startDate: Date | null
  endDate: Date | null
  isActive: boolean
  coreMembers: CommitteeUser[]
  executiveMembers: CommitteeUser[]
  selectedCoreMembers: Record<string, string>
  selectedExecutiveMember: string[]
}

export type CommitteeLazyLoadEvent = {
  first: number
  rows: number
  filters?: Record<string, unknown>
  sortField?: string | ((item: unknown) => string) | null
  sortOrder?: 0 | 1 | -1 | null
  multiSortMeta?: unknown[] | null
}
