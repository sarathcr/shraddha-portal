import type { AppCardModel, EntityKind } from '@/shared/types/appCard.types'

/** Static sample models for the AppCard stories; no API or mock interceptor involved. */
// Finance kinds have their own samples below
export const entitySamples: Record<
  Exclude<EntityKind, 'generic' | 'fund-group' | 'contribution'>,
  AppCardModel
> = {
  user: {
    title: 'Nisha Rao',
    subtitle: 'nisha.rao@shraddha.org',
    description: 'Member of the Sports and Cultural committees since 2024.',
    avatar: { kind: 'user', initials: 'NR' },
    status: { label: 'Active', tone: 'success' },
    meta: [
      { key: 'role', icon: 'pi pi-shield', value: 'Committee Member' },
      { key: 'joined', icon: 'pi pi-calendar', value: 'Mar 4, 2024' },
    ],
  },
  role: {
    title: 'Committee Administrator',
    description: 'Manages committee members, events and approval flows.',
    avatar: { kind: 'role' },
    status: { label: 'Active', tone: 'success' },
    meta: [
      { key: 'users', icon: 'pi pi-users', label: 'Users', value: '12' },
      { key: 'modules', icon: 'pi pi-th-large', label: 'Modules', value: '5' },
    ],
  },
  request: {
    title: 'Annual Sports Day',
    description: 'Venue booking, sports kits and refreshments for 300 participants.',
    emptyDescription: 'No description provided.',
    avatar: { kind: 'request' },
    status: { label: 'Pending', tone: 'brand' },
    meta: [
      { key: 'createdBy', icon: 'pi pi-user', value: 'Nisha Rao' },
      { key: 'createdAt', icon: 'pi pi-calendar', value: 'Nov 20, 2026' },
      { key: 'approver', label: 'Current Approver', value: 'Arun Menon', emphasis: true },
    ],
  },
  approval: {
    title: 'Laptop Refresh for Design Team',
    description: 'Replacing six laptops that are past their support window.',
    avatar: { kind: 'approval' },
    status: { label: 'Stage 2: Finance Review', tone: 'brand' },
    meta: [
      { key: 'requestedBy', icon: 'pi pi-user', value: 'Alex Morgan' },
      { key: 'submittedAt', icon: 'pi pi-calendar', value: 'Submitted Nov 18, 2026' },
    ],
  },
  committee: {
    title: 'Cultural Committee',
    subtitle: '2026 – 2027 term',
    description: 'Plans the annual fest, Onam celebrations and monthly cultural evenings.',
    avatar: { kind: 'committee' },
    status: { label: 'Active', tone: 'success' },
    meta: [
      { key: 'members', icon: 'pi pi-users', label: 'Members', value: '9' },
      { key: 'president', icon: 'pi pi-user', value: 'Arun Menon' },
    ],
  },
  event: {
    title: 'Onam Celebration 2026',
    subtitle: 'Main Auditorium',
    description: 'Pookalam competition, sadhya and cultural programmes.',
    avatar: { kind: 'event', tone: 'warning' },
    status: { label: 'Upcoming', tone: 'warning' },
    meta: [{ key: 'date', icon: 'pi pi-calendar', value: 'Sep 5, 2026' }],
  },
  module: {
    title: 'Request Management',
    description: 'Requests, approval flows and request types.',
    avatar: { kind: 'module' },
    status: { label: 'Disabled', tone: 'neutral' },
    meta: [{ key: 'subModules', icon: 'pi pi-sitemap', label: 'Sub-modules', value: '3' }],
  },
}

/** Finance examples: a fund group, a month of monthly contributions, a voluntary contribution */
export const financeSamples: Record<'fundGroup' | 'month' | 'voluntary', AppCardModel> = {
  fundGroup: {
    title: 'Annual Fund',
    description: 'Primary annual contribution drive.',
    avatar: { kind: 'fund-group' },
    meta: [
      { key: 'members', icon: 'pi pi-users', label: 'Members', value: '3' },
      { key: 'coordinator', icon: 'pi pi-user', label: 'Coordinator', value: 'Asha Nair' },
    ],
  },
  month: {
    title: 'October 2026',
    avatar: { icon: 'pi pi-calendar' },
    status: { label: 'In progress', tone: 'warning' },
    meta: [
      {
        key: 'collected',
        icon: 'pi pi-wallet',
        label: 'Collected',
        value: '₹2,000',
        emphasis: true,
      },
      { key: 'pendingGroups', icon: 'pi pi-users', label: 'Pending Groups', value: '1' },
    ],
  },
  voluntary: {
    title: 'Temple Renovation',
    description: 'Temple Renovation drive for the committee year.',
    avatar: { kind: 'contribution' },
    status: { label: 'Completed', tone: 'success' },
    meta: [
      { key: 'createdOn', icon: 'pi pi-calendar', label: 'Created On', value: 'Sep 12, 2026' },
      {
        key: 'collected',
        icon: 'pi pi-wallet',
        label: 'Collected',
        value: '₹5,000',
        emphasis: true,
      },
    ],
  },
}

export const longContentSample: AppCardModel = {
  title:
    'Comprehensive Multi-Department Infrastructure Modernisation Programme Including Network Upgrades, Workstation Replacement and Accessibility Improvements Across All Floors',
  subtitle: 'Facilities, IT Services, HR and Finance departments — joint programme 2026-2027',
  description:
    'This programme replaces ageing network switches, upgrades every workstation to the current standard build, installs new audio-visual systems in all conference rooms, and adds ramps, tactile signage and hearing loops on every floor. '.repeat(
      3,
    ),
  avatar: { kind: 'request' },
  status: { label: 'Concern Raised', tone: 'warning' },
  meta: [
    {
      key: 'email',
      icon: 'pi pi-envelope',
      value: 'infrastructure.modernisation.programme.office@shraddha.org',
    },
    { key: 'createdAt', icon: 'pi pi-calendar', value: 'Oct 24, 2026' },
  ],
}

/** Viewports for the responsive grid stories (1, 2 and 3 columns). */
export const CARD_VIEWPORTS = {
  mobile: { name: 'Mobile 375', styles: { width: '375px', height: '812px' }, type: 'mobile' },
  tablet: { name: 'Tablet 768', styles: { width: '768px', height: '1024px' }, type: 'tablet' },
  desktop: { name: 'Desktop 1280', styles: { width: '1280px', height: '900px' }, type: 'desktop' },
} as const
