import { describe, expect, it } from 'vitest'
import { makeRequest, makeStage } from '@/test/requestFactories'
import type { RequestStatus } from '../types/request.types'
import { EMPTY_REQUEST_DESCRIPTION, toApprovalCard, toRequestCard } from './requestCardMapper'

const metaValue = (meta: { key: string; value: string }[] | undefined, key: string) =>
  meta?.find((m) => m.key === key)?.value

describe('toRequestCard', () => {
  it('maps a request to the card model', () => {
    const card = toRequestCard(
      makeRequest({
        title: 'Annual Sports Day',
        descriptionHtml: '<p>Venue &amp; <strong>kits</strong>&nbsp;for 2026</p>',
        createdBy: 'Nisha Rao',
        createdAt: '2026-11-20T10:00:00.000Z',
        currentApproverName: 'Arun Menon',
      }),
    )
    expect(card).toEqual({
      title: 'Annual Sports Day',
      description: 'Venue & kits for 2026',
      emptyDescription: EMPTY_REQUEST_DESCRIPTION,
      avatar: { kind: 'request' },
      status: { label: 'Pending', tone: 'brand' },
      meta: [
        { key: 'createdBy', icon: 'pi pi-user', value: 'Nisha Rao' },
        { key: 'createdAt', icon: 'pi pi-calendar', value: 'Nov 20, 2026' },
        {
          key: 'currentApprover',
          label: 'Current Approver',
          value: 'Arun Menon',
          emphasis: true,
        },
      ],
    })
  })

  it.each<[RequestStatus, string, string]>([
    ['Pending', 'Pending', 'brand'],
    ['Approved', 'Approved', 'success'],
    ['ConcernRaised', 'Concern Raised', 'warning'],
    ['Cancelled', 'Cancelled', 'danger'],
  ])('maps the %s status to its label and tone', (status, label, tone) => {
    expect(toRequestCard(makeRequest({ status })).status).toEqual({ label, tone })
  })

  it('uses an em dash for a missing approver, creator or invalid date', () => {
    const { meta } = toRequestCard(
      makeRequest({ currentApproverName: '', createdBy: '', createdAt: 'not-a-date' }),
    )
    expect(metaValue(meta, 'currentApprover')).toBe('—')
    expect(metaValue(meta, 'createdBy')).toBe('—')
    expect(metaValue(meta, 'createdAt')).toBe('—')
  })

  it('leaves an empty or blank description empty, so the card shows the fallback', () => {
    expect(toRequestCard(makeRequest({ descriptionHtml: '' })).description).toBe('')
    expect(toRequestCard(makeRequest({ descriptionHtml: '<p><br></p>' })).description).toBe('')
  })

  it('does not truncate long descriptions; the card clamps them', () => {
    const long = 'word '.repeat(200).trim()
    expect(toRequestCard(makeRequest({ descriptionHtml: `<p>${long}</p>` })).description).toBe(long)
  })
})

describe('toApprovalCard', () => {
  it('shows the active stage in the brand tone', () => {
    const card = toApprovalCard(
      makeRequest({
        createdBy: 'Nisha Rao',
        createdAt: '2026-11-20T10:00:00.000Z',
        stages: [
          makeStage({ sequence: 1, status: 'Completed' }),
          makeStage({ sequence: 2, title: 'Finance Review', status: 'Active' }),
        ],
      }),
    )
    expect(card.avatar).toEqual({ kind: 'approval' })
    expect(card.status).toEqual({ label: 'Stage 2: Finance Review', tone: 'brand' })
    expect(card.emptyDescription).toBe(EMPTY_REQUEST_DESCRIPTION)
    expect(card.meta).toEqual([
      { key: 'requestedBy', icon: 'pi pi-user', value: 'Nisha Rao' },
      { key: 'submittedAt', icon: 'pi pi-calendar', value: 'Submitted Nov 20, 2026' },
    ])
  })

  it('lets a raised concern override the active stage', () => {
    const card = toApprovalCard(
      makeRequest({
        status: 'ConcernRaised',
        stages: [makeStage({ sequence: 2, status: 'Active' })],
      }),
    )
    expect(card.status).toEqual({ label: 'Concern Raised', tone: 'warning' })
  })

  it('falls back to the request status when no stage is active', () => {
    const card = toApprovalCard(makeRequest({ status: 'Approved', stages: [] }))
    expect(card.status).toEqual({ label: 'Approved', tone: 'success' })
  })

  it('strips HTML from the description and handles an invalid date', () => {
    const card = toApprovalCard(
      makeRequest({ descriptionHtml: '<ul><li>One</li><li>Two</li></ul>', createdAt: '' }),
    )
    expect(card.description).toBe('One Two')
    expect(metaValue(card.meta, 'submittedAt')).toBe('Submitted —')
  })
})
