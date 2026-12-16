import type { BadgeTone } from '@/shared/components/AppBadge.vue'

/** Entity kinds the shared card knows a default avatar icon for. */
export type EntityKind =
  | 'user'
  | 'role'
  | 'request'
  | 'approval'
  | 'committee'
  | 'event'
  | 'module'
  | 'fund-group'
  | 'contribution'
  | 'generic'

export interface AppCardAvatar {
  /** Picks the default icon; default `generic` */
  kind?: EntityKind
  /** PrimeIcons class; overrides the kind icon */
  icon?: string
  /** Shown instead of an icon, e.g. initials of a user name */
  initials?: string
  /** Avatar colour; default `brand` */
  tone?: BadgeTone
}

export interface AppCardMeta {
  key: string
  /** PrimeIcons class */
  icon?: string
  /** E.g. `Current Approver` */
  label?: string
  value: string
  /** Shows the value in the brand colour */
  emphasis?: boolean
  /** Forces this metadata item onto a new full-width line. */
  breakBefore?: boolean
}

export interface AppCardStatus {
  label: string
  tone: BadgeTone
}

/** The data part of the card's props, as page-level mappers produce it. */
export interface AppCardModel {
  title: string
  subtitle?: string
  description?: string
  emptyDescription?: string
  avatar?: AppCardAvatar | false
  status?: AppCardStatus
  meta?: AppCardMeta[]
}
