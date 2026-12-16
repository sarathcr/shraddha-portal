import { initialRequests, type MockApprovalRecord } from './requestSeedData'

/** The mock's session store and response envelopes, shared by the request fixtures. */

export interface MockResult {
  status: number
  data: unknown
}

const REQUESTS_KEY = 'shraddha_mock_approval_requests'
const LAST_ID_KEY = 'shraddha_mock_approval_last_id'

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

export const failure = (status: number, message: string): MockResult => ({
  status,
  data: { succeeded: false, message, data: null, errors: null },
})

export const success = <T>(data: T, status = 200, message: string | null = null): MockResult => ({
  status,
  data: { succeeded: true, message, data, errors: null },
})

export const storage = (): Storage | null =>
  typeof window !== 'undefined' && window.sessionStorage ? window.sessionStorage : null

export function readStored<T>(key: string): T | null {
  try {
    const raw = storage()?.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

export function writeStored(key: string, value: unknown): void {
  try {
    storage()?.setItem(key, JSON.stringify(value))
  } catch {
    // Quota errors only lose persistence across reloads
  }
}

let inMemoryRequests: MockApprovalRecord[] | null = null

export function loadRecords(): MockApprovalRecord[] {
  const stored = readStored<MockApprovalRecord[]>(REQUESTS_KEY)
  if (stored) return stored
  inMemoryRequests ??= clone(initialRequests)
  return inMemoryRequests
}

export function saveRecords(records: MockApprovalRecord[]): void {
  inMemoryRequests = records
  writeStored(REQUESTS_KEY, records)
}

/** Ids are never reissued, so a deleted request cannot come back as a different one. */
export function nextRequestId(): number {
  const records = loadRecords()
  return Math.max(100, readStored<number>(LAST_ID_KEY) ?? 0, ...records.map((r) => r.id)) + 1
}

export function rememberIssuedIds(): void {
  writeStored(LAST_ID_KEY, nextRequestId() - 1)
}

export function resetStoredRequests(): void {
  saveRecords(clone(initialRequests))
  try {
    storage()?.removeItem(LAST_ID_KEY)
  } catch {
    // Storage is optional in mock mode
  }
}
