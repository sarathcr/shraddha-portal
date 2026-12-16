export const REQUIRED_USER_IMPORT_HEADERS = [
  'Name',
  'Email',
  'EmployeeId',
  'DateOfBirth',
  'Team',
  'Role',
  'Status',
] as const

export class UserCsvError extends Error {}

export interface UserImportRow {
  rowNumber: number
  name: string
  employeeId: string
  dob: Date | null
  email: string
  team: string
  role: string
  statusLabel: string
  status: boolean
}

const parseCsv = (contents: string): string[][] => {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < contents.length; i += 1) {
    const char = contents[i]
    if (char === '"') {
      if (quoted && contents[i + 1] === '"') {
        cell += '"'
        i += 1
      } else quoted = !quoted
    } else if (char === ',' && !quoted) {
      row.push(cell)
      cell = ''
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && contents[i + 1] === '\n') i += 1
      row.push(cell)
      if (row.some((value) => value.trim())) rows.push(row)
      row = []
      cell = ''
    } else cell += char
  }
  if (quoted) throw new UserCsvError('The CSV contains an unclosed quoted value.')
  row.push(cell)
  if (row.some((value) => value.trim())) rows.push(row)
  return rows
}

const parseImportDate = (value: string): Date | null => {
  const normalized = value.trim()
  const yearFirst = /^(\d{4})-(\d{2})-(\d{2})$/.exec(normalized)
  const dayFirst = /^(\d{2})[/-](\d{2})[/-](\d{4})$/.exec(normalized)
  if (!yearFirst && !dayFirst) return null
  const [, first, second, third] = yearFirst ?? dayFirst!
  const [year, month, day] = yearFirst ? [first, second, third] : [third, second, first]
  const date = new Date(Number(year), Number(month) - 1, Number(day))
  return date.getFullYear() === Number(year) &&
    date.getMonth() === Number(month) - 1 &&
    date.getDate() === Number(day)
    ? date
    : null
}

export const parseUserCsvPreview = (contents: string): UserImportRow[] => {
  const records = parseCsv(contents)
  if (records.length < 2)
    throw new UserCsvError('The CSV must include a header and at least one user row.')
  const headers = records[0].map((header) => header.trim())
  const indexes = new Map(headers.map((header, index) => [header.toLowerCase(), index]))
  return records.slice(1).map((cells, index): UserImportRow => {
    const value = (header: string): string =>
      cells[indexes.get(header.toLowerCase()) ?? -1]?.trim() ?? ''
    const rawName = value('Name')
    const rawEmail = value('Email')
    const employeeId = value('EmployeeId')
    const dobRaw = value('DateOfBirth')
    const dob = parseImportDate(dobRaw)
    const teamName = value('Team')
    const roleName = value('Role')
    const rawStatus = value('Status')
    const statusValue = rawStatus || 'Active'
    const row: UserImportRow = {
      rowNumber: index + 2,
      name: rawName,
      employeeId,
      dob,
      email: rawEmail,
      team: teamName,
      role: roleName,
      statusLabel: statusValue,
      status: /^active$/i.test(statusValue),
    }
    return row
  })
}
