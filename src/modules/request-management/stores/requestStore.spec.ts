import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { makeHttpError, makeRequest } from '@/test/requestFactories'
import { approvalService } from '../services/approvalService'
import { requestService } from '../services/requestService'
import type { PagedRequests } from '../types/request.types'
import { useRequestStore } from './requestStore'

const QUERY = { pageNumber: 1, pageSize: 10, filterMap: {} }
const page = (id: string, totalRecords = 1): PagedRequests => ({
  items: [makeRequest({ id })],
  totalRecords,
})

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('useRequestStore', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    setActivePinia(createPinia())
  })

  describe('lists', () => {
    it('stores rows and totals, tracking loading', async () => {
      vi.spyOn(requestService, 'getMyRequests').mockResolvedValue(page('1', 25))
      const store = useRequestStore()
      const load = store.loadMyRequests(QUERY)
      expect(store.requestsLoading).toBe(true)
      await load
      expect(store.requestsLoading).toBe(false)
      expect(store.requests[0]?.id).toBe('1')
      expect(store.requestsTotal).toBe(25)
      expect(store.requestsError).toBeNull()
    })

    it('reports a failure with the API message and clears rows', async () => {
      const spy = vi.spyOn(approvalService, 'getAssignedApprovals')
      spy.mockResolvedValueOnce(page('1'))
      const store = useRequestStore()
      await store.loadAssignedApprovals(QUERY)

      spy.mockRejectedValueOnce(makeHttpError(500, 'Service down'))
      await store.loadAssignedApprovals(QUERY)
      expect(store.approvalsError).toBe('Service down')
      expect(store.approvals).toEqual([])
      expect(store.approvalsTotal).toBe(0)
      expect(store.approvalsLoading).toBe(false)
    })

    it('clears a previous error on the next load', async () => {
      const spy = vi.spyOn(requestService, 'getMyRequests')
      spy.mockRejectedValueOnce(new Error('Boom'))
      const store = useRequestStore()
      await store.loadMyRequests(QUERY)
      expect(store.requestsError).toBe('Boom')

      spy.mockResolvedValueOnce(page('1'))
      await store.loadMyRequests(QUERY)
      expect(store.requestsError).toBeNull()
    })

    it('ignores a stale response that arrives after a newer one', async () => {
      const first = deferred<PagedRequests>()
      const second = deferred<PagedRequests>()
      vi.spyOn(requestService, 'getMyRequests')
        .mockReturnValueOnce(first.promise)
        .mockReturnValueOnce(second.promise)
      const store = useRequestStore()

      const firstLoad = store.loadMyRequests(QUERY)
      const secondLoad = store.loadMyRequests(QUERY)
      second.resolve(page('new'))
      await secondLoad
      first.resolve(page('old'))
      await firstLoad

      expect(store.requests[0]?.id).toBe('new')
      expect(store.requestsLoading).toBe(false)
    })

    it('ignores a stale failure, and stays loading until the newest call ends', async () => {
      const first = deferred<PagedRequests>()
      const second = deferred<PagedRequests>()
      vi.spyOn(requestService, 'getMyRequests')
        .mockReturnValueOnce(first.promise)
        .mockReturnValueOnce(second.promise)
      const store = useRequestStore()

      const firstLoad = store.loadMyRequests(QUERY)
      const secondLoad = store.loadMyRequests(QUERY)
      first.reject(new Error('stale failure'))
      await firstLoad
      expect(store.requestsError).toBeNull()
      expect(store.requestsLoading).toBe(true)

      second.resolve(page('new'))
      await secondLoad
      expect(store.requests[0]?.id).toBe('new')
    })
  })

  describe('current request', () => {
    it('loads details and clears another request while loading', async () => {
      const spy = vi.spyOn(requestService, 'getRequestById')
      spy.mockResolvedValueOnce(makeRequest({ id: '1' }))
      const store = useRequestStore()
      await store.loadRequest('1')
      expect(store.currentRequest?.id).toBe('1')

      const pending = deferred<ReturnType<typeof makeRequest>>()
      spy.mockReturnValueOnce(pending.promise)
      const load = store.loadRequest('2')
      expect(store.currentRequest).toBeNull()
      expect(store.currentLoading).toBe(true)
      pending.resolve(makeRequest({ id: '2' }))
      await load
      expect(store.currentRequest?.id).toBe('2')
      expect(store.currentLoading).toBe(false)
    })

    it('keeps the request on screen while reloading the same one', async () => {
      const spy = vi.spyOn(requestService, 'getRequestById')
      spy.mockResolvedValueOnce(makeRequest({ id: '1' }))
      const store = useRequestStore()
      await store.loadRequest('1')

      const pending = deferred<ReturnType<typeof makeRequest>>()
      spy.mockReturnValueOnce(pending.promise)
      const load = store.loadRequest('1')
      expect(store.currentRequest?.id).toBe('1')
      pending.resolve(makeRequest({ id: '1', title: 'Fresh' }))
      await load
      expect(store.currentRequest?.title).toBe('Fresh')
    })

    it('reports a failed load', async () => {
      vi.spyOn(requestService, 'getRequestById').mockRejectedValue(makeHttpError(403, 'No access'))
      const store = useRequestStore()
      await store.loadRequest('1')
      expect(store.currentError).toBe('No access')
      expect(store.currentRequest).toBeNull()
      expect(store.currentLoading).toBe(false)
    })

    it('ignores a stale details response', async () => {
      const first = deferred<ReturnType<typeof makeRequest>>()
      vi.spyOn(requestService, 'getRequestById')
        .mockReturnValueOnce(first.promise)
        .mockResolvedValueOnce(makeRequest({ id: '2' }))
      const store = useRequestStore()
      const firstLoad = store.loadRequest('1')
      await store.loadRequest('2')
      first.resolve(makeRequest({ id: '1' }))
      await firstLoad
      expect(store.currentRequest?.id).toBe('2')
    })

    it('updates from an action response with no additional details request', async () => {
      const detailsSpy = vi.spyOn(requestService, 'getRequestById')
      const updated = makeRequest({ status: 'Approved' })
      const actionSpy = vi.spyOn(approvalService, 'submitAction').mockResolvedValue(updated)
      const store = useRequestStore()

      await expect(store.submitAction('102', { action: 'Approve' })).resolves.toEqual(updated)

      expect(actionSpy).toHaveBeenCalledWith('102', { action: 'Approve' })
      expect(store.currentRequest?.status).toBe('Approved')
      expect(detailsSpy).not.toHaveBeenCalled()
    })

    it('does not let an in-flight details load overwrite an action response', async () => {
      const pending = deferred<ReturnType<typeof makeRequest>>()
      vi.spyOn(requestService, 'getRequestById').mockReturnValueOnce(pending.promise)
      vi.spyOn(approvalService, 'submitAction').mockResolvedValue(
        makeRequest({ status: 'Approved' }),
      )
      const store = useRequestStore()

      const load = store.loadRequest('102')
      await store.submitAction('102', { action: 'Approve' })
      pending.resolve(makeRequest({ status: 'Pending' }))
      await load

      expect(store.currentRequest?.status).toBe('Approved')
      expect(store.currentLoading).toBe(false)
    })

    it('rejects a failed action and leaves the request as it was', async () => {
      const error = makeHttpError(422, 'Too late')
      vi.spyOn(requestService, 'getRequestById').mockResolvedValue(makeRequest())
      vi.spyOn(approvalService, 'submitAction').mockRejectedValue(error)
      const store = useRequestStore()
      await store.loadRequest('102')

      await expect(store.submitAction('102', { action: 'Approve' })).rejects.toBe(error)
      expect(store.currentRequest?.status).toBe('Pending')
    })
  })

  describe('update and delete', () => {
    const form = { title: 'T', descriptionHtml: '<p>D</p>', requestTypeId: 2, stages: [] }

    it('publishes the update, which opening the details does not fetch again', async () => {
      const get = vi.spyOn(requestService, 'getRequestById').mockResolvedValue(makeRequest())
      vi.spyOn(requestService, 'updateRequest').mockResolvedValue(makeRequest({ title: 'New' }))
      const store = useRequestStore()

      await store.updateRequest('102', form)
      await store.openRequest('102')
      expect(get).not.toHaveBeenCalled()
      expect(store.currentRequest?.title).toBe('New')

      // Only once: a later visit reads the server again
      await store.openRequest('102')
      expect(get).toHaveBeenCalledTimes(1)
    })

    it('supersedes a details response that arrives after the update', async () => {
      const pending = deferred<ReturnType<typeof makeRequest>>()
      vi.spyOn(requestService, 'getRequestById').mockReturnValue(pending.promise)
      vi.spyOn(requestService, 'updateRequest').mockResolvedValue(makeRequest({ title: 'New' }))
      const store = useRequestStore()

      const load = store.loadRequest('102')
      await store.updateRequest('102', form)
      pending.resolve(makeRequest({ title: 'Stale' }))
      await load

      expect(store.currentRequest?.title).toBe('New')
      expect(store.currentLoading).toBe(false)
    })

    it('drops the current request on delete, ignoring a late details response', async () => {
      const pending = deferred<ReturnType<typeof makeRequest>>()
      vi.spyOn(requestService, 'getRequestById').mockReturnValue(pending.promise)
      vi.spyOn(requestService, 'deleteRequest').mockResolvedValue()
      const store = useRequestStore()

      const load = store.loadRequest('102')
      await store.deleteRequest('102')
      pending.resolve(makeRequest())
      await load

      expect(store.currentRequest).toBeNull()
      expect(store.currentLoading).toBe(false)
    })

    it('rejects a failed update or delete and keeps the request', async () => {
      const error = makeHttpError(500)
      vi.spyOn(requestService, 'getRequestById').mockResolvedValue(makeRequest())
      vi.spyOn(requestService, 'updateRequest').mockRejectedValue(error)
      vi.spyOn(requestService, 'deleteRequest').mockRejectedValue(error)
      const store = useRequestStore()
      await store.loadRequest('102')

      await expect(store.updateRequest('102', form)).rejects.toBe(error)
      await expect(store.deleteRequest('102')).rejects.toBe(error)
      expect(store.currentRequest?.title).toBe('Stage 2 Request')
    })
  })
})
