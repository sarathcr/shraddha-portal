import { beforeEach, describe, expect, it, vi } from 'vitest'
import { approvalApi } from '@/shared/constants'
import { makeHttpError } from '@/test/requestFactories'
import { approvalService } from './approvalService'
import { requestService } from './requestService'

vi.mock('@/shared/constants', () => ({
  approvalApi: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const QUERY = { pageNumber: 2, pageSize: 5, filterMap: { search: 'budget', status: 'Pending' } }
const BODY = {
  pagination: { pageNumber: 2, pageSize: 5 },
  filterMap: { search: 'budget', status: 'Pending' },
}
const DETAILS = {
  id: 7,
  title: 'T',
  description: '<p>D</p>',
  status: 'Pending',
  currentStageOrder: 1,
  createdByUserId: 3,
  createdByName: 'Alex',
  createdByEmail: 'a@e',
  createdAt: 'c',
  completedAt: null,
  concernRecipient: null,
  availableActions: ['Approve'],
  stages: [],
  history: [],
}

describe('requestService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('update and delete', () => {
    const stages = [
      {
        sequence: 1,
        title: 'Committee President',
        approverUserId: 12,
        approverName: 'Anita',
        approverEmail: 'p@e',
      },
    ]
    const form = { title: 'T', descriptionHtml: '<p>D</p>', requestTypeId: 2, stages }
    const sent = {
      title: 'T',
      description: '<p>D</p>',
      requestTypeId: 2,
      stages: [{ stageOrder: 1, stageName: 'Committee President', approverUserId: 12 }],
    }
    const url = '/requests/7'

    it('puts the create-shaped payload and returns the details view', async () => {
      vi.mocked(approvalApi.put).mockResolvedValueOnce({ data: { succeeded: true, data: DETAILS } })
      const result = await requestService.updateRequest('7', form)
      expect(approvalApi.put).toHaveBeenCalledWith(url, sent)
      expect(result).toMatchObject({ id: '7', descriptionHtml: '<p>D</p>' })
    })

    it('includes the logistics when the request has them', async () => {
      vi.mocked(approvalApi.put).mockResolvedValueOnce({ data: { succeeded: true, data: DETAILS } })
      const logistics = {
        venue: 'Hall',
        startAt: new Date(2026, 11, 5, 9, 30),
        endAt: new Date(2026, 11, 6, 17, 0),
      }
      await requestService.updateRequest('7', { ...form, logistics })
      expect(approvalApi.put).toHaveBeenCalledWith(url, {
        ...sent,
        venue: 'Hall',
        startDate: '2026-12-05',
        startTime: '09:30:00',
        endDate: '2026-12-06',
        endTime: '17:00:00',
      })
    })

    it('deletes by id', async () => {
      vi.mocked(approvalApi.delete).mockResolvedValueOnce({
        data: { succeeded: true, data: { id: 7 } },
      })
      await requestService.deleteRequest('7')
      expect(approvalApi.delete).toHaveBeenCalledWith(url)
    })

    it('treats succeeded: false as a failure of either call', async () => {
      const refused = { data: { succeeded: false, message: 'Refused' } }
      vi.mocked(approvalApi.put).mockResolvedValueOnce(refused)
      vi.mocked(approvalApi.delete).mockResolvedValueOnce(refused)
      await expect(requestService.updateRequest('7', form)).rejects.toThrow('Refused')
      await expect(requestService.deleteRequest('7')).rejects.toThrow('Refused')
    })
  })

  it('posts the my-requests query and maps rows and the total', async () => {
    vi.mocked(approvalApi.post).mockResolvedValueOnce({
      data: {
        succeeded: true,
        totalRecords: 12,
        data: [
          {
            id: 1,
            title: 'T',
            descriptionPreview: 'P',
            createdByName: 'A',
            createdByEmail: 'a@e',
            createdAt: 'c',
            status: 'Pending',
            currentStageOrder: 1,
            currentStageName: 'S',
            currentApproverName: 'N',
            currentApproverEmail: 'n@e',
          },
        ],
      },
    })
    const result = await requestService.getMyRequests(QUERY)
    expect(approvalApi.post).toHaveBeenCalledWith('/requests/my-requests/pagination', BODY)
    expect(result.totalRecords).toBe(12)
    expect(result.items[0]).toMatchObject({ id: '1', currentApproverName: 'N' })
  })

  it('falls back to the row count when no total is returned', async () => {
    vi.mocked(approvalApi.post).mockResolvedValueOnce({ data: { succeeded: true, data: [] } })
    expect((await requestService.getMyRequests(QUERY)).totalRecords).toBe(0)
  })

  it('gets details by ID and maps them', async () => {
    vi.mocked(approvalApi.get).mockResolvedValueOnce({ data: { succeeded: true, data: DETAILS } })
    const result = await requestService.getRequestById('7')
    expect(approvalApi.get).toHaveBeenCalledWith('/requests/7')
    expect(result).toMatchObject({ id: '7', descriptionHtml: '<p>D</p>' })
  })

  it('throws the API message on succeeded: false', async () => {
    vi.mocked(approvalApi.get).mockResolvedValueOnce({
      data: { succeeded: false, message: 'Hidden' },
    })
    await expect(requestService.getRequestById('7')).rejects.toThrow('Hidden')
    vi.mocked(approvalApi.get).mockResolvedValueOnce({ data: { succeeded: true } })
    await expect(requestService.getRequestById('7')).rejects.toThrow('Failed to load the request.')
  })

  it('posts the contract payload when creating', async () => {
    vi.mocked(approvalApi.post).mockResolvedValueOnce({
      data: { succeeded: true, data: { id: 9, status: 'Pending' } },
    })
    const result = await requestService.createRequest({
      title: 'T',
      descriptionHtml: '<p>D</p>',
      requestTypeId: 2,
      stages: [
        {
          sequence: 1,
          title: 'Committee President',
          approverUserId: 12,
          approverName: 'A',
          approverEmail: 'a@e',
        },
      ],
    })
    expect(approvalApi.post).toHaveBeenCalledWith('/requests', {
      title: 'T',
      description: '<p>D</p>',
      requestTypeId: 2,
      stages: [{ stageOrder: 1, stageName: 'Committee President', approverUserId: 12 }],
    })
    expect(result).toEqual({ id: 9, status: 'Pending' })
  })

  it('posts the logistics fields for an event request', async () => {
    vi.mocked(approvalApi.post).mockResolvedValueOnce({
      data: { succeeded: true, data: { id: 10, status: 'Pending' } },
    })
    await requestService.createRequest({
      title: 'T',
      descriptionHtml: 'D',
      requestTypeId: 1,
      logistics: {
        venue: ' Hall ',
        startAt: new Date(2026, 11, 5, 9, 30),
        endAt: new Date(2026, 11, 6, 8, 0),
      },
      stages: [],
    })
    expect(approvalApi.post).toHaveBeenLastCalledWith('/requests', {
      title: 'T',
      description: 'D',
      requestTypeId: 1,
      venue: 'Hall',
      startDate: '2026-12-05',
      endDate: '2026-12-06',
      startTime: '09:30:00',
      endTime: '08:00:00',
      stages: [],
    })
  })

  it('surfaces HTTP errors from create unchanged', async () => {
    const error = makeHttpError(422, 'No president')
    vi.mocked(approvalApi.post).mockRejectedValueOnce(error)
    await expect(
      requestService.createRequest({
        title: 'T',
        descriptionHtml: 'D',
        requestTypeId: 2,
        stages: [],
      }),
    ).rejects.toBe(error)
  })

  it('loads the default flow, or null without a president', async () => {
    vi.mocked(approvalApi.get).mockResolvedValueOnce({
      data: {
        succeeded: true,
        data: {
          president: { userId: 12, name: 'Anita', email: 'p@e', role: 'Committee President' },
          defaultStages: [
            { stageOrder: 1, stageName: 'President Stage', userId: 12, isFixed: true },
          ],
        },
      },
    })
    expect(await requestService.getDefaultFlow()).toEqual({
      stageName: 'President Stage',
      president: { userId: 12, name: 'Anita', email: 'p@e', department: 'Committee President' },
    })
    expect(approvalApi.get).toHaveBeenCalledWith('/default-flow')

    vi.mocked(approvalApi.get).mockResolvedValueOnce({
      data: { succeeded: true, data: { president: { userId: 12, name: 'Anita', email: 'p@e' } } },
    })
    expect((await requestService.getDefaultFlow())?.stageName).toBe('Committee President')

    vi.mocked(approvalApi.get).mockResolvedValueOnce({
      data: { succeeded: true, data: { president: null } },
    })
    expect(await requestService.getDefaultFlow()).toBeNull()
  })

  it('searches approvers through the URL, encoding the term', async () => {
    const approvers = [{ userId: 4, name: 'H', email: 'h@e', department: 'HR' }]
    vi.mocked(approvalApi.get).mockResolvedValue({ data: { succeeded: true, data: approvers } })

    expect(await requestService.searchApprovers(' hr@e ')).toEqual(approvers)
    expect(approvalApi.get).toHaveBeenCalledWith('/eligible-approvers?search=hr%40e')

    await requestService.searchApprovers()
    expect(approvalApi.get).toHaveBeenLastCalledWith('/eligible-approvers')
  })

  it('leaves Super Admins out of the approver search', async () => {
    const approver = (userId: number, roleName: string) => ({
      userId,
      name: 'N',
      email: 'n@e',
      department: '',
      roles: [{ id: 1, roleName }],
    })
    const data = [approver(1, 'Admin'), approver(5, 'Super Admin'), approver(6, 'HR')]
    vi.mocked(approvalApi.get).mockResolvedValue({ data: { succeeded: true, data } })

    expect((await requestService.searchApprovers()).map((a) => a.userId)).toEqual([6])
  })
})

describe('approvalService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('posts the assigned query and maps rows', async () => {
    vi.mocked(approvalApi.post).mockResolvedValueOnce({
      data: {
        succeeded: true,
        totalRecords: 3,
        data: [
          {
            id: 1,
            title: 'T',
            descriptionPreview: 'P',
            requestByName: 'A',
            requestByEmail: 'a@e',
            submittedDate: 's',
            status: 'Pending',
            stageOrder: 2,
            stageName: 'HR',
          },
        ],
      },
    })
    const result = await approvalService.getAssignedApprovals(QUERY)
    expect(approvalApi.post).toHaveBeenCalledWith('/assigned/pagination', BODY)
    expect(result.totalRecords).toBe(3)
    expect(result.items[0]).toMatchObject({ id: '1', createdBy: 'A' })
  })

  it.each([
    [{ action: 'Approve', message: '<p>ok</p>' }],
    [{ action: 'Cancel', message: '<p>stop</p>' }],
    [{ action: 'RaiseConcern', message: '<p>why</p>', targetStageOrder: 1 }],
    [{ action: 'RaiseConcern', message: '<p>why</p>', targetRequester: true }],
    [{ action: 'ResolveConcern', message: '<p>fixed</p>' }],
    [{ action: 'RevokeApproval', message: '<p>undo</p>' }],
  ] as const)('posts %j to the single action endpoint', async (payload) => {
    vi.mocked(approvalApi.post).mockResolvedValueOnce({ data: { succeeded: true, data: DETAILS } })
    const result = await approvalService.submitAction('7', payload)
    expect(approvalApi.post).toHaveBeenCalledWith('/7/action', payload)
    expect(result.id).toBe('7')
  })

  it('surfaces HTTP errors from actions unchanged', async () => {
    const error = makeHttpError(403, 'Not yours')
    vi.mocked(approvalApi.post).mockRejectedValueOnce(error)
    await expect(approvalService.submitAction('7', { action: 'Approve' })).rejects.toBe(error)
  })
})
