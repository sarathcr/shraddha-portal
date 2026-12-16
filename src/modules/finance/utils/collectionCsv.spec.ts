import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  csvField,
  csvSlug,
  downloadCsv,
  monthlyCsvFilename,
  toCollectionCsv,
  voluntaryCsvFilename,
} from './collectionCsv'
import { fundGroupCollectionsSample } from '@/stories/fixtures/fundCollection.sample'

describe('csvField', () => {
  it('quotes commas, quotes and line breaks, doubling inner quotes', () => {
    expect(csvField('Doe, "JJ"')).toBe('"Doe, ""JJ"""')
    expect(csvField('two\nlines')).toBe('"two\nlines"')
    expect(csvField('plain')).toBe('plain')
  })

  it('writes nothing for missing values', () => {
    expect(csvField(null)).toBe('')
    expect(csvField(undefined)).toBe('')
    expect(csvField('')).toBe('')
  })

  it('neutralises text a spreadsheet would run as a formula', () => {
    expect(csvField('=SUM(A1)')).toBe("'=SUM(A1)")
    expect(csvField('+1')).toBe("'+1")
    expect(csvField('-x')).toBe("'-x")
    expect(csvField('@cmd')).toBe("'@cmd")
  })
})

describe('toCollectionCsv', () => {
  it('writes a header and one row per member', () => {
    const groups = fundGroupCollectionsSample
    const lines = toCollectionCsv(groups).split('\r\n')
    expect(lines[0]).toBe(
      'Fund Group,Coordinator,Member,Due Amount,Paid Amount,Paid On,Status,Transfer Status',
    )
    const memberCount = groups.reduce((sum, group) => sum + group.members.length, 0)
    expect(lines).toHaveLength(memberCount + 1)
  })

  it('writes plain two-decimal amounts, ISO dates and status labels', () => {
    const group = fundGroupCollectionsSample[0]!
    const csv = toCollectionCsv([
      {
        ...group,
        fundGroupName: 'Annual Fund',
        coordinatorName: 'Asha Nair',
        transferStatus: 'awaiting-approval',
        members: [
          {
            ...group.members[0]!,
            memberName: 'Doe, "JJ"',
            dueAmount: 500,
            paidAmount: 450.5,
            paidOn: '2026-11-03',
            status: 'paid',
          },
          {
            ...group.members[0]!,
            memberName: 'Ravi',
            dueAmount: 500,
            paidAmount: null,
            paidOn: null,
            status: 'pending',
          },
        ],
      },
    ])
    expect(csv.split('\r\n').slice(1)).toEqual([
      'Annual Fund,Asha Nair,"Doe, ""JJ""",500.00,450.50,2026-11-03,Paid,Awaiting Approval',
      'Annual Fund,Asha Nair,Ravi,500.00,,,Pending,Awaiting Approval',
    ])
  })

  it('leaves out Due Amount for voluntary contributions', () => {
    const group = fundGroupCollectionsSample[0]!
    const lines = toCollectionCsv([group], { showDue: false }).split('\r\n')
    expect(lines[0]).toBe(
      'Fund Group,Coordinator,Member,Paid Amount,Paid On,Status,Transfer Status',
    )
    expect(lines[1]!.split(',')).toHaveLength(7)
  })

  it('writes only the header for a month without fund groups', () => {
    expect(toCollectionCsv([]).split('\r\n')).toHaveLength(1)
  })
})

describe('downloading', () => {
  afterEach(() => vi.restoreAllMocks())

  it('names the file after the month or contribution', () => {
    expect(monthlyCsvFilename('2026-11')).toBe('monthly-collection-2026-11.csv')
    expect(voluntaryCsvFilename('Temple Renovation')).toBe(
      'voluntary-collection-temple-renovation.csv',
    )
  })

  it('slugs names to lower-case kebab parts', () => {
    expect(csvSlug('  Flood Relief / 2026 ')).toBe('flood-relief-2026')
    expect(csvSlug('Café Fund')).toBe('cafe-fund')
    expect(csvSlug('***')).toBe('export')
  })

  it('saves a UTF-8 CSV with a BOM through a temporary link', () => {
    const create = vi.fn<(blob: Blob) => string>(() => 'blob:csv')
    const revoke = vi.fn()
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    downloadCsv('monthly-collection-2026-11.csv', 'a,b')
    const blob = create.mock.calls[0]![0]
    expect(blob.type).toBe('text/csv;charset=utf-8')
    // The 3-byte UTF-8 BOM, then `a,b`
    expect(blob.size).toBe(6)
    expect(click).toHaveBeenCalledTimes(1)
    expect(revoke).toHaveBeenCalledWith('blob:csv')
    expect(document.querySelector('a[download]')).toBeNull()
  })
})
