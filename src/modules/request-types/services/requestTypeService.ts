import axios from 'axios'
import { approvalApi } from '@/shared/constants'
import type { ApiResponse } from '@/shared/types'
import type {
  PagedRequestTypes,
  RequestType,
  RequestTypeListQuery,
  RequestTypePayload,
} from '../types/requestType.types'

const BASE = '/request-types'

export interface ServiceMessage {
  message: string
}

/** Extracts the most useful backend message from a failed call. */
export function toErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const body = err.response?.data as ApiResponse | undefined
    return body?.errors?.[0] || body?.message || fallback
  }
  return err instanceof Error && err.message ? err.message : fallback
}

async function call<T>(fn: () => Promise<{ data: ApiResponse<T> }>, fallback: string) {
  try {
    const { data } = await fn()
    if (data.succeeded === false) throw new Error(data.errors?.[0] || data.message || fallback)
    return data
  } catch (err) {
    throw new Error(toErrorMessage(err, fallback))
  }
}

export const requestTypeService = {
  async list(
    query: RequestTypeListQuery,
    fallback = 'Failed to load request types.',
  ): Promise<PagedRequestTypes> {
    const body = await call<RequestType[]>(
      () =>
        approvalApi.post(`${BASE}/pagination`, {
          pagination: { pageNumber: query.pageNumber, pageSize: query.pageSize },
          multiSortedColumns: query.multiSortedColumns ?? [],
          filterMap: query.filterMap ?? {},
        }),
      fallback,
    )
    return {
      items: body.data ?? [],
      totalRecords: body.totalRecords ?? body.data?.length ?? 0,
      pageNumber: body.pageNumber ?? query.pageNumber,
      pageSize: body.pageSize ?? query.pageSize,
    }
  },

  async create(payload: RequestTypePayload): Promise<ServiceMessage> {
    const body = await call<RequestType>(() => approvalApi.post(BASE, payload), 'Failed to create.')
    return { message: body.message || 'Request type created successfully.' }
  },

  async update(id: RequestType['id'], payload: RequestTypePayload): Promise<ServiceMessage> {
    const body = await call<RequestType>(
      () => approvalApi.put(`${BASE}/${encodeURIComponent(String(id))}`, payload),
      'Failed to update.',
    )
    return { message: body.message || 'Request type updated successfully.' }
  },

  async remove(id: RequestType['id']): Promise<ServiceMessage> {
    const body = await call<unknown>(
      () => approvalApi.delete(`${BASE}/${encodeURIComponent(String(id))}`),
      'Failed to delete.',
    )
    return { message: body.message || 'Request type deleted successfully.' }
  },

  async updateStatus(id: RequestType['id'], isActive: boolean): Promise<ServiceMessage> {
    const body = await call<unknown>(
      () => approvalApi.put(`${BASE}/${encodeURIComponent(String(id))}/status`, { isActive }),
      'Failed to update status.',
    )
    return { message: body.message || 'Status updated successfully.' }
  },
}
