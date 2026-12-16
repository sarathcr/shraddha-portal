import type {
  RequestType,
  RequestTypePayload,
} from '@/modules/request-types/types/requestType.types'

export interface MockResult {
  status: number
  data: unknown
}

export const MOCK_IN_USE_REQUEST_TYPE_ID = 1

const base: RequestType[] = [
  {
    id: 1,
    name: 'Event Approval',
    description: 'Event request',
    requiresEventLogistics: true,
    isActive: true,
  },
  {
    id: 2,
    name: 'Budget Approval',
    description: 'Budget request',
    requiresEventLogistics: false,
    isActive: true,
  },
  {
    id: 3,
    name: 'General',
    description: null,
    requiresEventLogistics: false,
    isActive: false,
  },
]

// Enough rows to exercise pagination (default page size is 10)
const samples = (): RequestType[] =>
  Array.from({ length: 22 }, (_, i) => ({
    id: i + 4,
    name: `Sample Type ${i + 1}`,
    description: i % 3 === 0 ? null : `Sample request type ${i + 1}`,
    requiresEventLogistics: i % 2 === 0,
    isActive: i % 4 !== 0,
  }))

// The store is kept most recently created or changed first, so a higher seed id comes earlier
const seed = (): RequestType[] => [...base.map((t) => ({ ...t })), ...samples()].reverse()

let store: RequestType[] = seed()
let nextId = 26

export const findRequestType = (id: unknown): RequestType | undefined =>
  store.find((t) => t.id === id)

export const resetRequestTypeFixture = (): void => {
  store = seed()
  nextId = 26
}

const ok = (data: unknown, message: string, extra: object = {}): MockResult => ({
  status: 200,
  data: { succeeded: true, statusCode: 200, errors: null, message, data, ...extra },
})

const fail = (status: number, message: string): MockResult => ({
  status,
  data: { succeeded: false, statusCode: status, errors: [message], message, data: null },
})

const nameKey = (name: string): string => name.trim().toLowerCase()

const nameTaken = (name: string, exceptId?: number): boolean =>
  store.some((t) => nameKey(t.name) === nameKey(name) && t.id !== exceptId)

const duplicateName = (): MockResult => fail(409, 'A request type with this name already exists.')

/** Keeps only the supported fields, whatever else the caller sent. */
const toRecord = (id: number, payload: RequestTypePayload): RequestType => ({
  id,
  name: payload.name,
  description: payload.description,
  requiresEventLogistics: payload.requiresEventLogistics,
  isActive: payload.isActive,
})

const moveToFront = (record: RequestType): void => {
  store = [record, ...store.filter((t) => t.id !== record.id)]
}

export function getRequestTypesPage(body: {
  pagination?: { pageNumber?: number; pageSize?: number }
}): MockResult {
  const pageNumber = body?.pagination?.pageNumber ?? 1
  const pageSize = body?.pagination?.pageSize ?? 10
  const items = store.slice((pageNumber - 1) * pageSize, pageNumber * pageSize)
  return ok(items, 'Request types retrieved successfully.', {
    pageNumber,
    pageSize,
    totalRecords: store.length,
    totalPages: Math.max(1, Math.ceil(store.length / pageSize)),
  })
}

export function createRequestType(payload: RequestTypePayload): MockResult {
  if (nameTaken(payload.name)) return duplicateName()
  const created = toRecord(nextId++, payload)
  moveToFront(created)
  return ok(created, 'Request type created successfully.')
}

export function updateRequestType(id: number, payload: RequestTypePayload): MockResult {
  if (!findRequestType(id)) return fail(404, 'Request type not found.')
  if (nameTaken(payload.name, id)) return duplicateName()
  const updated = toRecord(id, payload)
  moveToFront(updated)
  return ok(updated, 'Request type updated successfully.')
}

export function deleteRequestType(id: number): MockResult {
  if (id === MOCK_IN_USE_REQUEST_TYPE_ID)
    return fail(409, 'Request type is used by existing requests and cannot be deleted.')
  const before = store.length
  store = store.filter((t) => t.id !== id)
  return store.length === before
    ? fail(404, 'Request type not found.')
    : ok(null, 'Request type deleted successfully.')
}

export function setRequestTypeStatus(id: number, isActive: boolean): MockResult {
  const found = store.find((t) => t.id === id)
  if (!found) return fail(404, 'Request type not found.')
  found.isActive = isActive
  moveToFront(found)
  return ok(found, 'Request type status updated successfully.')
}
