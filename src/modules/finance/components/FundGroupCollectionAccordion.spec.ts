import { describe, expect, it } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import Tooltip from 'primevue/tooltip'
import FundGroupCollectionAccordion from './FundGroupCollectionAccordion.vue'
import { ActionMenuStub } from '../test/actionMenuStub'
import {
  fundGroupCollectionsSample,
  transferSample,
  voluntaryGroupCollectionsSample,
} from '@/stories/fixtures/fundCollection.sample'
import type { FundGroupCollectionDto } from '../types/fundCollection.types'

// fg-1: 2 of 3 paid · fg-2: fully paid with a marked member, ready · fg-3: transferred
const [OPEN, READY] = fundGroupCollectionsSample as [
  FundGroupCollectionDto,
  FundGroupCollectionDto,
  ...FundGroupCollectionDto[],
]

const mountAccordion = (props: Record<string, unknown> = {}) =>
  mount(FundGroupCollectionAccordion, {
    props: { groups: fundGroupCollectionsSample, ...props },
    global: {
      plugins: [PrimeVue],
      directives: { tooltip: Tooltip },
      stubs: { ActionMenu: ActionMenuStub, RouterLink: RouterLinkStub },
    },
  })
type Wrapper = ReturnType<typeof mountAccordion>

const expand = async (wrapper: Wrapper, index = 0) =>
  wrapper.findAll('button[aria-expanded]')[index]!.trigger('click')
const row = (wrapper: Wrapper, id: string) => wrapper.get(`[data-testid="accordion-${id}"]`)
const stat = (wrapper: Wrapper, id: string, key: string) =>
  row(wrapper, id)
    .get(`[data-testid="stat-${key}"]`)
    .findAll('span')
    .map((span) => span.text())
const headers = (wrapper: Wrapper) => wrapper.findAll('th').map((th) => th.text())
const actions = (wrapper: Wrapper) =>
  wrapper.findAll('.action-menu button').map((b) => b.attributes('data-testid'))

describe('FundGroupCollectionAccordion', () => {
  it('heads each group with initials, coordinator, stats and only the transfer status', () => {
    const wrapper = mountAccordion()
    const toggles = wrapper.findAll('button[aria-expanded="false"]')
    expect(toggles).toHaveLength(3)
    expect(toggles[0]!.attributes('aria-label')).toBe(
      'Annual Fund, collected ₹950.00, 2 of 3 paid, Not transferred',
    )
    const first = row(wrapper, 'fg-1')
    expect(first.get('[data-testid="group-initials"]').text()).toBe('AF')
    expect(first.text()).toContain('Coordinator: Asha Nair')
    expect(stat(wrapper, 'fg-1', 'collected')).toEqual(['Collected', '₹950.00'])
    expect(stat(wrapper, 'fg-1', 'expected')).toEqual(['Expected', '₹1,500.00'])
    expect(stat(wrapper, 'fg-1', 'paid')).toEqual(['Paid', '2 of 3'])
    expect(first.get('[data-testid="group-transfer-status"]').text()).toBe('Not transferred')
    // No collection status (In progress / Completed) in the header
    expect(first.find('[data-testid="group-status"]').exists()).toBe(false)
    expect(first.get('[data-testid="group-header"]').text()).not.toContain('In progress')
    const badges = first.get('[data-testid="group-badges"]').findAllComponents({ name: 'AppBadge' })
    expect(badges.map((b: { text(): string }) => b.text())).toEqual(['Not transferred'])
    expect(first.find('[role="progressbar"]').exists()).toBe(false)
    expect(row(wrapper, 'fg-3').get('[data-testid="group-transfer-status"]').text()).toBe(
      'Transferred',
    )
  })

  it('left-aligns Collected, Expected and Paid after the name, wrapping below on narrow screens', () => {
    const header = row(mountAccordion(), 'fg-1').get('[data-testid="group-header"]')
    const parts = header.element.children
    expect([...parts].map((el) => el.getAttribute('data-testid'))).toEqual([
      'group-identity',
      'group-stats',
    ])
    const stats = header.get('[data-testid="group-stats"]')
    // Desktop: identity | divider + stats; below sm the stats take their own left-aligned line
    expect(stats.classes()).toEqual(
      expect.arrayContaining(['justify-start', 'w-full', 'sm:w-auto', 'sm:border-l']),
    )
    expect(stats.classes()).not.toContain('sm:ml-auto')
    expect(header.get('[data-testid="group-identity"]').classes()).not.toContain('flex-1')
    stats.findAll('[data-testid^="stat-"]').forEach((block) => {
      expect(block.classes()).toContain('items-start')
      expect(block.classes()).not.toContain('text-right')
    })
    // Caption label, body value; Collected is emphasised
    const collected = header.get('[data-testid="stat-collected"]').findAll('span')
    expect(collected[0]!.classes()).toContain('text-role-caption')
    expect(collected[1]!.classes()).toEqual(
      expect.arrayContaining(['text-role-body', 'font-semibold', 'text-brand-primary']),
    )
  })

  it('keeps one group open at a time', async () => {
    const wrapper = mountAccordion()
    const states = () =>
      wrapper.findAll('button[aria-expanded]').map((t) => t.attributes('aria-expanded'))
    await expand(wrapper, 0)
    await expand(wrapper, 1)
    expect(states()).toEqual(['false', 'true', 'false'])
    expect(wrapper.find('#fund-group-fg-1-panel').exists()).toBe(false)
    await expand(wrapper, 1)
    expect(states()).toEqual(['false', 'false', 'false'])
  })

  it('puts View request, the transfer status and the chevron, in that order, outside the toggle', async () => {
    const wrapper = mountAccordion({
      groups: [
        {
          ...OPEN,
          transferStatus: 'awaiting-approval',
          transfer: { ...transferSample, status: 'awaiting-approval', canViewRequest: true },
        },
      ],
    })
    const accordion = row(wrapper, OPEN.fundGroupId)
    const cluster = accordion.get('[data-testid="group-badges"]')
    expect(
      accordion.get('button[aria-expanded]').find('[data-testid="group-badges"]').exists(),
    ).toBe(false)
    expect([...cluster.element.children].map((el) => el.getAttribute('data-testid'))).toEqual([
      `transfer-request-link-${OPEN.fundGroupId}`,
      'group-transfer-status',
      'group-chevron',
    ])
    // The chevron toggles the row; the toggle button keeps the status in its label
    await cluster.get('[data-testid="group-chevron"]').trigger('click')
    expect(accordion.get('button[aria-expanded]').attributes('aria-expanded')).toBe('true')
    expect(accordion.get('button[aria-expanded]').attributes('aria-label')).toContain(
      'Awaiting Approval',
    )
  })

  it('expands and collapses a group and lists member amounts', async () => {
    const wrapper = mountAccordion()
    await expand(wrapper)
    const toggles = wrapper.findAll('button[aria-expanded]')
    expect(toggles.map((t) => t.attributes('aria-expanded'))).toEqual(['true', 'false', 'false'])
    expect(headers(wrapper)).toEqual(
      expect.arrayContaining(['Member', 'Due Amount', 'Paid Amount', 'Paid On', 'Status']),
    )
    const panel = wrapper.get('#fund-group-fg-1-panel').text()
    expect(panel).toContain('Aarav Mehta')
    expect(panel).toContain('₹450')
    expect(panel).toContain('Oct 30, 2026')
    await expand(wrapper)
    expect(wrapper.find('#fund-group-fg-1-panel').exists()).toBe(false)
  })

  it('has no member actions when amount changes are not allowed', async () => {
    const wrapper = mountAccordion()
    await expand(wrapper)
    expect(actions(wrapper)).toEqual([])
  })

  it('offers actions by member status and emits them', async () => {
    const wrapper = mountAccordion({ canEdit: true, canDelete: true })
    await expand(wrapper)
    expect(actions(wrapper)).toEqual([
      'add-fg-1-u1',
      'mark-paid-fg-1-u1',
      'mark-not-paid-fg-1-u1',
      'edit-fg-1-u3',
      'delete-fg-1-u3',
      'edit-fg-1-u4',
      'delete-fg-1-u4',
    ])
    for (const id of [
      'add-fg-1-u1',
      'mark-paid-fg-1-u1',
      'mark-not-paid-fg-1-u1',
      'edit-fg-1-u3',
      'delete-fg-1-u4',
    ])
      await wrapper.get(`[data-testid="${id}"]`).trigger('click')
    await expand(wrapper, 1)
    expect(actions(wrapper)).toEqual([
      'edit-fg-2-u2',
      'delete-fg-2-u2',
      'remove-mark-fg-2-u5',
      'remove-mark-fg-2-u8',
    ])
    await wrapper.get('[data-testid="remove-mark-fg-2-u5"]').trigger('click')
    expect(wrapper.emitted('add')![0]).toEqual([OPEN, OPEN.members[0]])
    expect(wrapper.emitted('mark-paid')![0]).toEqual([OPEN, OPEN.members[0]])
    expect(wrapper.emitted('mark-not-paid')![0]).toEqual([OPEN, OPEN.members[0]])
    expect(wrapper.emitted('edit')![0]).toEqual([OPEN, OPEN.members[1]])
    expect(wrapper.emitted('delete')![0]).toEqual([OPEN, OPEN.members[2]])
    expect(wrapper.emitted('remove-mark')![0]).toEqual([READY, READY.members[1]])
  })

  it('shows Marked as paid with a note of the comment, who and when', async () => {
    const wrapper = mountAccordion()
    await expand(wrapper, 1)
    const marked = wrapper
      .findAll('#fund-group-fg-2-panel tbody tr')
      .find((tr) => tr.text().includes('Ravi Kumar'))!
    expect(marked.text()).toContain('Marked as paid')
    expect(marked.findAll('td').map((td) => td.text())).toContain('—')
    expect(marked.get('[data-testid="mark-note-u5"]').attributes('aria-label')).toBe(
      'Marked as paid: Member on long-term medical leave; waived by committee.. Marked by Arun Kumar on Oct 28, 2026',
    )
  })

  it('shows Not Paid with a note, no paid amount and a ₹0 due', async () => {
    const wrapper = mountAccordion()
    await expand(wrapper, 1)
    const row = wrapper
      .findAll('#fund-group-fg-2-panel tbody tr')
      .find((tr) => tr.text().includes('Dev Anand'))!
    expect(row.text()).toContain('Not Paid')
    expect(row.findAll('td').map((td) => td.text())).toEqual(expect.arrayContaining(['₹0', '—']))
    expect(row.get('[data-testid="mark-note-u8"]').attributes('aria-label')).toBe(
      'Marked as not paid: Member opted out for this month.. Marked by Arun Kumar on Oct 28, 2026',
    )
  })

  it('hides Delete Amount and Remove Mark without delete permission', async () => {
    const wrapper = mountAccordion({ canEdit: true, canDelete: false })
    await expand(wrapper)
    await expand(wrapper, 1)
    expect(actions(wrapper).some((id) => id!.startsWith('delete-'))).toBe(false)
    expect(actions(wrapper).some((id) => id!.startsWith('remove-mark-'))).toBe(false)
  })

  it('hides due and expected amounts for voluntary contributions', async () => {
    const wrapper = mountAccordion({ groups: voluntaryGroupCollectionsSample, showDue: false })
    expect(stat(wrapper, 'fg-1', 'collected')).toEqual(['Collected', '₹1,000.00'])
    expect(row(wrapper, 'fg-1').find('[data-testid="stat-expected"]').exists()).toBe(false)
    await expand(wrapper)
    expect(headers(wrapper)).not.toContain('Due Amount')
  })

  it('disables Transfer with a hint until the group can transfer, and emits it when it can', async () => {
    const wrapper = mountAccordion({ allowTransfer: true })
    await expand(wrapper)
    const disabled = wrapper.get('[data-testid="transfer-fg-1"]')
    expect(disabled.attributes()).toHaveProperty('disabled')
    expect(disabled.attributes('aria-describedby')).toBe('transfer-hint-fg-1')
    expect(wrapper.get('#transfer-hint-fg-1').text()).toBe(
      'Available when every member is paid, marked as paid, or marked as not paid.',
    )
    await expand(wrapper, 1)
    const enabled = wrapper.get('[data-testid="transfer-fg-2"]')
    expect(enabled.attributes()).not.toHaveProperty('disabled')
    await enabled.trigger('click')
    expect(wrapper.emitted('transfer')![0]).toEqual([READY])
  })

  const childIds = (el: Element) =>
    [...el.children].map(
      (child) =>
        child.getAttribute('data-testid') ?? child.firstElementChild?.getAttribute('data-testid'),
    )

  it('puts Transfer to Treasurer, after its hint, at the right end, with no per-group export', async () => {
    const wrapper = mountAccordion({ allowTransfer: true })
    await expand(wrapper)
    const panel = wrapper.get('#fund-group-fg-1-panel')
    const actions = panel.get('[data-testid="transfer-actions"]')
    expect(actions.classes()).toEqual(expect.arrayContaining(['justify-end', 'flex-wrap']))
    expect(childIds(actions.element)).toEqual(['transfer-hint', 'transfer-fg-1'])
    expect(panel.find('[data-testid^="export-group-"]').exists()).toBe(false)
    expect(panel.findAll('button').some((b) => b.text().includes('Export CSV'))).toBe(false)
  })

  it('says Nothing to transfer when every member is marked as paid', async () => {
    const allMarked: FundGroupCollectionDto = {
      ...READY,
      collectedAmount: 0,
      canTransfer: false,
      members: READY.members.map((m) => ({ ...m, paidAmount: null, status: 'marked-paid' })),
    }
    const wrapper = mountAccordion({ groups: [allMarked], allowTransfer: true })
    await expand(wrapper)
    expect(wrapper.get('[data-testid="transfer-hint"]').text()).toBe('Nothing to transfer.')
  })

  it('shows the transfer details instead of the button, and no member actions', async () => {
    const wrapper = mountAccordion({ allowTransfer: true, canEdit: true, canDelete: true })
    await expand(wrapper, 2)
    const details = wrapper.get('#fund-group-fg-3-panel [data-testid="transfer-details"]')
    expect(details.text()).toContain('Transferred ₹1,000.00')
    expect(details.text()).toContain('by Arun Kumar')
    // View screenshot opens a popup, not a new tab, and the group stays open
    const view = details.get('[data-testid="view-screenshot-fg-3"]')
    expect(view.element.tagName).toBe('BUTTON')
    expect(view.text()).toBe('View screenshot')
    expect(details.find('a[target="_blank"]').exists()).toBe(false)
    const preview = () => wrapper.findComponent({ name: 'ScreenshotPreviewDialog' })
    expect(preview().props()).toMatchObject({
      visible: false,
      url: transferSample.screenshotUrl,
      name: transferSample.screenshotName,
    })
    await view.trigger('click')
    expect(preview().props('visible')).toBe(true)
    expect(wrapper.findAll('button[aria-expanded]')[2]!.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('[data-testid="transfer-fg-3"]').exists()).toBe(false)
    expect(actions(wrapper)).toEqual([])
  })

  it('hides Transfer without permission, keeping the details', async () => {
    const wrapper = mountAccordion({ allowTransfer: false })
    await expand(wrapper, 1)
    expect(wrapper.find('[data-testid="transfer-actions"]').exists()).toBe(false)
    await expand(wrapper, 2)
    expect(wrapper.find('[data-testid="transfer-details"]').exists()).toBe(true)
  })

  describe('locks member actions once a transfer is submitted', () => {
    const withTransfer = (
      group: FundGroupCollectionDto,
      status: 'awaiting-approval' | 'rejected',
    ): FundGroupCollectionDto => ({
      ...group,
      fundGroupId: `${group.fundGroupId}-${status}`,
      transferStatus: status === 'rejected' ? 'not-transferred' : 'awaiting-approval',
      canTransfer: status === 'rejected',
      transfer: {
        id: 't-9',
        amount: group.collectedAmount,
        transferredOn: '2026-11-02T10:00:00Z',
        transferredByName: 'Arun Kumar',
        screenshotName: 'r.png',
        screenshotUrl: 'https://example.org/r.png',
        status,
        approvalRequestId: 301,
        approvedByName: null,
        approvedOn: null,
        rejectionReason: status === 'rejected' ? 'Wrong amount' : null,
      },
    })
    const actionColumns = (wrapper: Wrapper, id: string) =>
      row(wrapper, id).findAll('.baseTable__actions-column, .baseTable__actions-header').length

    it('hides the Action column of an awaiting group only, keeping it for the others', async () => {
      const awaiting = withTransfer(OPEN, 'awaiting-approval')
      const wrapper = mountAccordion({
        groups: [awaiting, OPEN],
        canEdit: true,
        canDelete: true,
        allowTransfer: true,
      })
      await expand(wrapper, 0)
      expect(row(wrapper, awaiting.fundGroupId).find('.action-menu').exists()).toBe(false)
      expect(actionColumns(wrapper, awaiting.fundGroupId)).toBe(0)
      expect(
        row(wrapper, awaiting.fundGroupId).get('[data-testid="group-transfer-status"]').text(),
      ).toBe('Awaiting Approval')
      expect(row(wrapper, awaiting.fundGroupId).text()).toContain('Awaiting Treasurer approval')
      await expand(wrapper, 1)
      expect(actionColumns(wrapper, OPEN.fundGroupId)).toBeGreaterThan(0)
      expect(row(wrapper, OPEN.fundGroupId).findAll('.action-menu').length).toBeGreaterThan(0)
    })

    it('shows the actions again, with the reason, after a rejection', async () => {
      const rejected = withTransfer(OPEN, 'rejected')
      const wrapper = mountAccordion({
        groups: [rejected],
        canEdit: true,
        canDelete: true,
        allowTransfer: true,
      })
      await expand(wrapper, 0)
      expect(row(wrapper, rejected.fundGroupId).findAll('.action-menu').length).toBeGreaterThan(0)
      expect(wrapper.get('[data-testid="transfer-rejected"]').text()).toContain('Wrong amount')
      // The rejection note is on its own line above the right-aligned button row
      const bar = wrapper.get('[data-testid="transfer-bar"]').element
      expect([...bar.children].map((el) => el.getAttribute('data-testid'))).toEqual([
        'transfer-rejected',
        'transfer-actions',
      ])
      expect(wrapper.find(`[data-testid="transfer-${rejected.fundGroupId}"]`).exists()).toBe(true)
    })
  })

  describe('View request link in the header', () => {
    const at = (
      status: FundGroupCollectionDto['transferStatus'],
      requestId: number | null,
      canViewRequest = true,
    ) => ({
      ...OPEN,
      fundGroupId: `fg-${status}`,
      transferStatus: status,
      transfer: { ...transferSample, approvalRequestId: requestId, canViewRequest },
    })
    const link = (wrapper: Wrapper, id: string) =>
      wrapper.find(`[data-testid="transfer-request-link-${id}"]`)

    it('links an awaiting or transferred group to its request, beside the transfer badge', () => {
      const groups = [at('awaiting-approval', 301), at('transferred', 302)]
      const wrapper = mountAccordion({ groups })
      const awaiting = link(wrapper, 'fg-awaiting-approval')
      expect(awaiting.text()).toBe('View request')
      expect(wrapper.findAllComponents(RouterLinkStub).map((l) => l.props('to'))).toEqual([
        '/approvals/301',
        '/approvals/302',
      ])
      // In the row's actions area, outside the toggle button
      const row = wrapper.get('[data-testid="accordion-fg-awaiting-approval"]')
      expect(
        row.get('button[aria-expanded]').find('[data-testid^="transfer-request-link"]').exists(),
      ).toBe(false)
      expect(awaiting.attributes('aria-label')).toBe(
        `View the transfer request for ${OPEN.fundGroupName}`,
      )
    })

    it('has no link when the viewer cannot open the request (only the Treasurer can)', () => {
      const wrapper = mountAccordion({
        groups: [
          at('awaiting-approval', 301, false),
          { ...at('transferred', 302), transfer: { ...transferSample, approvalRequestId: 302 } },
        ],
      })
      expect(wrapper.findAllComponents(RouterLinkStub)).toHaveLength(0)
      // The status still shows
      expect(wrapper.findAll('[data-testid="group-transfer-status"]')).toHaveLength(2)
    })

    it('has no link when not transferred, or without a request id', () => {
      const wrapper = mountAccordion({
        groups: [at('not-transferred', 301), at('awaiting-approval', null)],
      })
      expect(wrapper.findAllComponents(RouterLinkStub)).toHaveLength(0)
    })

    it('does not expand or collapse the group when clicked', async () => {
      const wrapper = mountAccordion({ groups: [at('awaiting-approval', 301)] })
      await link(wrapper, 'fg-awaiting-approval').trigger('click')
      expect(wrapper.get('button[aria-expanded]').attributes('aria-expanded')).toBe('false')
    })
  })
})
