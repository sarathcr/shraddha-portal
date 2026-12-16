import type { MockHttpResponse } from './mockHttpResponse'
import { apiError, fieldErrors, jsonResponse, pathSegment } from './mockRouteUtils'
import {
  TRANSFERRED_MESSAGE,
  findMockFinanceCommittee,
  hasOpenTransfer,
} from './fixtures/fundCollection.fixture'
import { collectionLabel, createFundTransferRequest } from './fundTransferApprovals'
import {
  MOCK_TRANSFERRED_BY,
  TRANSFER_FILE_TYPES,
  TRANSFER_MAX_BYTES,
  addTransfer,
} from './fixtures/treasurerTransfer.fixture'
import type { FundGroupCollectionDto } from '@/modules/finance/types/fundCollection.types'

/** Transfer path suffix `…/fund-groups/{fundGroupId}/transfers` */
export const TRANSFER_PATH = '\\/fund-groups\\/[^/?]+\\/transfers\\/?'

export const NOT_FULLY_PAID_MESSAGE =
  'Every member must be paid or marked as paid before transferring.'
export const AMOUNT_MISMATCH_MESSAGE = 'Amount must equal the collected amount.'

interface TransferFields {
  committeeId: string | null
  amount: string
  screenshot: File | null
}

/** Reads the multipart body; plain objects are accepted too, as the interceptor may pass them */
export const readTransferForm = (body: unknown): TransferFields => {
  const read = (key: string): unknown =>
    body instanceof FormData ? body.get(key) : (body as Record<string, unknown> | null)?.[key]
  const screenshot = read('screenshot')
  return {
    committeeId: (read('committeeId') as string | null) ?? null,
    amount: String(read('amount') ?? ''),
    screenshot: screenshot instanceof File ? screenshot : null,
  }
}

/** The group rules: none awaiting or approved, fully paid, something collected, amount = collected */
const groupRuleError = (group: FundGroupCollectionDto, amount: string) => {
  if (hasOpenTransfer(group)) return apiError(409, TRANSFERRED_MESSAGE)
  if (group.members.some((member) => member.status === 'pending'))
    return apiError(400, NOT_FULLY_PAID_MESSAGE)
  if (group.collectedAmount <= 0) return apiError(400, 'Nothing to transfer.')
  if (Number(amount) !== group.collectedAmount)
    return jsonResponse(400, {
      message: AMOUNT_MISMATCH_MESSAGE,
      errors: { amount: [AMOUNT_MISMATCH_MESSAGE] },
    })
  return null
}

const fileError = (file: File | null) =>
  file && TRANSFER_FILE_TYPES.includes(file.type) && file.size <= TRANSFER_MAX_BYTES
    ? null
    : fieldErrors({ screenshot: ['Upload a PNG, JPG, WEBP or PDF up to 5 MB.'] })

const screenshotUrl = (file: File): string =>
  typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : `mock://${file.name}`

/**
 * Records a transfer for the group in the URL (`…/{kind}/{key}/fund-groups/{id}/transfers`),
 * awaiting the Treasurer's approval, and raises its Fund Transfer request; `404` for an unknown group
 */
export const recordTransfer = (
  groups: FundGroupCollectionDto[],
  url: string,
  fields: TransferFields,
): MockHttpResponse => {
  const group = groups.find((item) => item.fundGroupId === pathSegment(url, 1))
  if (!group) return apiError(404, 'Fund group not found in this collection.')
  const invalid = groupRuleError(group, fields.amount) ?? fileError(fields.screenshot)
  if (invalid) return invalid
  const file = fields.screenshot!
  const transfer = addTransfer(group, {
    amount: group.collectedAmount,
    transferredOn: new Date().toISOString(),
    transferredByName: MOCK_TRANSFERRED_BY,
    screenshotName: file.name,
    screenshotUrl: screenshotUrl(file),
  })
  const kind = pathSegment(url, 4) === 'voluntary' ? 'voluntary' : 'monthly'
  const collection = {
    kind,
    label: collectionLabel(kind, pathSegment(url, 3)),
    committeeYear: findMockFinanceCommittee(fields.committeeId ?? '')?.year ?? '',
  } as const
  transfer.approvalRequestId = createFundTransferRequest(group, transfer, collection)
  return jsonResponse(201, transfer)
}
