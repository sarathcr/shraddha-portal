import { financeApi } from '@/shared/constants'
import type {
  FundCollectionUser,
  FundGroupDetailDto,
  FundGroupDto,
  FundGroupFormPayload,
} from '../types/fundGroup.types'

const groupPath = (id: string): string => `/${encodeURIComponent(id)}`

export const fundGroupService = {
  async getUsers(): Promise<FundCollectionUser[]> {
    const response = await financeApi.get<FundCollectionUser[]>('/users')
    return response.data
  },

  /** `search` is optional; the API matches it on name, description or coordinator name */
  async getFundGroups(search = ''): Promise<FundGroupDto[]> {
    const term = search.trim()
    const response = await financeApi.get<FundGroupDto[]>(
      term ? `/?search=${encodeURIComponent(term)}` : '/',
    )
    return response.data
  },

  async getFundGroup(id: string): Promise<FundGroupDetailDto> {
    const response = await financeApi.get<FundGroupDetailDto>(groupPath(id))
    return response.data
  },

  async createFundGroup(payload: FundGroupFormPayload): Promise<FundGroupDto> {
    const response = await financeApi.post<FundGroupDto>('/', payload)
    return response.data
  },

  async updateFundGroup(id: string, payload: FundGroupFormPayload): Promise<FundGroupDto> {
    const response = await financeApi.put<FundGroupDto>(groupPath(id), payload)
    return response.data
  },

  async deleteFundGroup(id: string): Promise<void> {
    await financeApi.delete(groupPath(id))
  },
}
