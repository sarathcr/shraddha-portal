import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/shared/constants'
import { moduleManagementService } from './moduleManagementService'

vi.mock('@/shared/constants', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}))

describe('moduleManagementService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('fetchModules calls /authorization/modules with includeInactive query param', async () => {
    const mockData = [
      { id: '1', module: 'Finance', parentModuleId: null, isActive: true },
      { id: '2', module: 'FundCollection', parentModuleId: 1, isActive: true },
    ]
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { data: mockData },
    })

    const result = await moduleManagementService.fetchModules(true)

    expect(api.get).toHaveBeenCalledWith('/modules', {
      params: { includeInactive: true },
    })
    expect(result).toEqual(mockData)
  })

  it('fetchModuleTree builds and returns a tree from the single /authorization/modules API', async () => {
    const mockFlat = [
      { id: '1', module: 'Finance', parentModuleId: null, isActive: true },
      { id: '2', module: 'FundCollection', parentModuleId: 1, isActive: true },
      { id: '3', module: 'Settings', parentModuleId: null, isActive: true },
    ]
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { data: mockFlat },
    })

    const tree = await moduleManagementService.fetchModuleTree(true)

    expect(api.get).toHaveBeenCalledWith('/modules', {
      params: { includeInactive: true },
    })
    expect(tree).toHaveLength(2)
    expect(tree[0].module).toBe('Finance')
    expect(tree[0].subModules).toHaveLength(1)
    expect(tree[0].subModules[0].module).toBe('FundCollection')
    expect(tree[1].module).toBe('Settings')
  })
})
