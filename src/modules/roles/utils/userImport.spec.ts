import { describe, expect, it } from 'vitest'
import { parseUserCsvPreview, REQUIRED_USER_IMPORT_HEADERS } from './userImport'

const headers = REQUIRED_USER_IMPORT_HEADERS.join(',')
const csv = (rows: string, columns = headers) => `${columns}\n${rows}`
const validRow = 'Nisha Rao,nisha@example.com,IN284,14/06/1991,Operations,Normal User,Active'

describe('userImport', () => {
  it('uses the required upload headers and previews a valid row', async () => {
    expect(REQUIRED_USER_IMPORT_HEADERS).toEqual([
      'Name',
      'Email',
      'EmployeeId',
      'DateOfBirth',
      'Team',
      'Role',
      'Status',
    ])
    const rows = parseUserCsvPreview(csv(validRow))
    expect(rows[0]).toMatchObject({
      rowNumber: 2,
      name: 'Nisha Rao',
      email: 'nisha@example.com',
      employeeId: 'IN284',
      team: 'Operations',
      role: 'Normal User',
      status: true,
    })
    expect(rows[0].dob).toEqual(new Date(1991, 5, 14))
  })

  it('matches trimmed headers without case sensitivity and ignores extra columns', async () => {
    const rows = parseUserCsvPreview(csv(`Ignored,${validRow}`, ` Note ,${headers},ExtraField`))
    expect(rows[0].name).toBe('Nisha Rao')
  })

  it('previews rows with missing headers and invalid values without client validation', () => {
    const rows = parseUserCsvPreview(
      csv('Bad Name,invalid-email,?,31/02/2000,Unknown,Unknown Role,Maybe', 'Name,Email'),
    )
    expect(rows[0].rowNumber).toBe(2)
    expect(rows[0].name).toBe('Bad Name')
    expect(rows[0].email).toBe('invalid-email')
    expect(rows[0].employeeId).toBe('')
    expect(rows[0].dob).toBeNull()
  })

  it.each(['1991-06-14', '14-06-1991', '14/06/1991'])(
    'accepts contract date format %s and defaults omitted status values to Active',
    async (date) => {
      const row = parseUserCsvPreview(
        csv(`Nisha Rao,nisha@example.com,IN284,${date},Operations,Normal User,`),
      )
      expect(row[0].statusLabel).toBe('Active')
      expect(row[0].status).toBe(true)
    },
  )

  it('rejects empty files and unclosed quoted values', async () => {
    expect(() => parseUserCsvPreview('')).toThrow(
      'The CSV must include a header and at least one user row.',
    )
    expect(() => parseUserCsvPreview(csv('"Nisha Rao,nisha@example.com'))).toThrow(
      'The CSV contains an unclosed quoted value.',
    )
  })
})
