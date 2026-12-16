import type { FundGroupCollectionDto } from '../types/fundCollection.types'
import { memberStatusBadge, transferStatusBadge } from './collectionDisplay'

const HEADER = ['Fund Group', 'Coordinator', 'Member', 'Due Amount', 'Paid Amount', 'Paid On']
const TRAILER = ['Status', 'Transfer Status']

/** Spreadsheet apps run a cell starting with these as a formula */
const FORMULA_START = /^[=+\-@\t\r]/

/** RFC 4180: quote a field with a comma, quote or line break, doubling inner quotes */
export const csvField = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined) return ''
  let text = String(value)
  if (typeof value === 'string' && FORMULA_START.test(text)) text = `'${text}`
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

const amount = (value: number | null): string => (value === null ? '' : value.toFixed(2))
const isoDate = (value: string | null): string => (value ? value.slice(0, 10) : '')

/**
 * One row per member of each fund group: amounts plain with two decimals, ISO dates and status
 * labels. `showDue: false` (voluntary contributions) leaves out the Due Amount column.
 */
export const toCollectionCsv = (
  groups: FundGroupCollectionDto[],
  { showDue = true }: { showDue?: boolean } = {},
): string => {
  const header = [...HEADER.filter((h) => showDue || h !== 'Due Amount'), ...TRAILER]
  const rows = groups.flatMap((group) =>
    group.members.map((member) => [
      group.fundGroupName,
      group.coordinatorName,
      member.memberName,
      ...(showDue ? [amount(member.dueAmount)] : []),
      amount(member.paidAmount),
      isoDate(member.paidOn),
      memberStatusBadge(member.status).label,
      transferStatusBadge(group.transferStatus).label,
    ]),
  )
  return [header, ...rows].map((row) => row.map(csvField).join(',')).join('\r\n')
}

/** A lower-case kebab file name part: `Temple Renovation` → `temple-renovation` */
export const csvSlug = (text: string): string =>
  text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'export'

/** `monthly-collection-2026-11.csv` */
export const monthlyCsvFilename = (month: string): string => `monthly-collection-${month}.csv`

/** `voluntary-collection-temple-renovation.csv` */
export const voluntaryCsvFilename = (name: string): string =>
  `voluntary-collection-${csvSlug(name)}.csv`

/** Saves the text as a UTF-8 CSV (with a BOM, so Excel reads ₹ and names correctly) */
export const downloadCsv = (filename: string, text: string): void => {
  const blob = new Blob(['﻿', text], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
