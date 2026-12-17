import { financeApi } from '@/shared/constants'
import type {
  CollectionKind,
  CollectionSettingsDto,
  CollectionSettingsPayload,
  CommitteeCollectionSummaryDto,
  MarkMemberPayload,
  MemberAmountPayload,
  MemberContributionDto,
  MonthlyContributionDetailDto,
  MonthlyContributionSummaryDto,
  VoluntaryContributionDetailDto,
  VoluntaryContributionDto,
  VoluntaryContributionPayload,
  TreasurerTransferDto,
  TreasurerTransferForm,
} from '../types/fundCollection.types'

// Queries are built into the URL so the mock interceptor can read them as well
const withCommittee = (path: string, committeeId: string): string =>
  `${path}?committeeId=${encodeURIComponent(committeeId)}`
const voluntaryPath = (id: string): string => `/voluntary/${encodeURIComponent(id)}`

/** A member of a fund group in a month (`YYYY-MM`) or a voluntary contribution (id) */
export interface MemberAmountTarget {
  kind: CollectionKind
  key: string
  fundGroupId: string
  memberId: string
}

/** A fund group of a month (`YYYY-MM`) or a voluntary contribution (id) */
export type FundGroupTarget = Omit<MemberAmountTarget, 'memberId'>

const groupPath = (target: FundGroupTarget): string =>
  `/${target.kind === 'monthly' ? 'monthly' : 'voluntary'}/${encodeURIComponent(target.key)}/fund-groups/${encodeURIComponent(target.fundGroupId)}`

const memberPath = (target: MemberAmountTarget): string =>
  `${groupPath(target)}/members/${encodeURIComponent(target.memberId)}`

const monthPath = (month: string): string => `/monthly/${encodeURIComponent(month)}`

export const fundCollectionService = {
  async getMonthly(committeeId: string): Promise<MonthlyContributionSummaryDto[]> {
    const response = await financeApi.get<MonthlyContributionSummaryDto[]>(
      withCommittee('/monthly', committeeId),
    )
    return response.data
  },

  async getMonthlyDetail(
    month: string,
    committeeId: string,
  ): Promise<MonthlyContributionDetailDto> {
    const response = await financeApi.get<MonthlyContributionDetailDto>(
      withCommittee(monthPath(month), committeeId),
    )
    return response.data
  },

  /** `search` is optional; the API matches it on name or description */
  async getVoluntary(committeeId: string, search = ''): Promise<VoluntaryContributionDto[]> {
    const term = search.trim()
    const url = withCommittee('/voluntary', committeeId)
    const response = await financeApi.get<VoluntaryContributionDto[]>(
      term ? `${url}&search=${encodeURIComponent(term)}` : url,
    )
    return response.data
  },

  async createVoluntary(payload: VoluntaryContributionPayload): Promise<VoluntaryContributionDto> {
    const response = await financeApi.post<VoluntaryContributionDto>('/voluntary', payload)
    return response.data
  },

  async getVoluntaryDetail(id: string): Promise<VoluntaryContributionDetailDto> {
    const response = await financeApi.get<VoluntaryContributionDetailDto>(voluntaryPath(id))
    return response.data
  },

  async updateVoluntary(
    id: string,
    payload: VoluntaryContributionPayload,
  ): Promise<VoluntaryContributionDto> {
    const response = await financeApi.put<VoluntaryContributionDto>(voluntaryPath(id), payload)
    return response.data
  },

  async deleteVoluntary(id: string): Promise<void> {
    await financeApi.delete(voluntaryPath(id))
  },

  /** Records or replaces a member's paid amount in a month or a voluntary contribution */
  async setMemberAmount(
    target: MemberAmountTarget,
    payload: MemberAmountPayload,
  ): Promise<MemberContributionDto> {
    const response = await financeApi.put<MemberContributionDto>(memberPath(target), payload)
    return response.data
  },

  /** Waives a Pending member with a comment */
  async markMemberPaid(
    target: MemberAmountTarget,
    payload: MarkMemberPayload,
  ): Promise<MemberContributionDto> {
    const response = await financeApi.put<MemberContributionDto>(
      `${memberPath(target)}/mark-paid`,
      payload,
    )
    return response.data
  },

  /** Records a Pending member as not paying, with a comment; collects nothing */
  async markMemberNotPaid(
    target: MemberAmountTarget,
    payload: MarkMemberPayload,
  ): Promise<MemberContributionDto> {
    const response = await financeApi.put<MemberContributionDto>(
      `${memberPath(target)}/mark-not-paid`,
      payload,
    )
    return response.data
  },

  /** Removes a member's recorded amount or mark */
  async deleteMemberAmount(target: MemberAmountTarget, committeeId: string): Promise<void> {
    await financeApi.delete(withCommittee(memberPath(target), committeeId))
  },

  /** Records a transfer to the treasurer, with its screenshot, as `multipart/form-data` */
  async createTransfer(
    target: FundGroupTarget,
    form: TreasurerTransferForm,
  ): Promise<TreasurerTransferDto> {
    const formData = new FormData()
    formData.append('committeeId', form.committeeId)
    formData.append('amount', String(form.amount))
    formData.append('screenshot', form.screenshot, form.screenshot.name)
    const response = await financeApi.post<TreasurerTransferDto>(
      `${groupPath(target)}/transfers`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    )
    return response.data
  },

  async getSummary(committeeId: string): Promise<CommitteeCollectionSummaryDto> {
    const response = await financeApi.get<CommitteeCollectionSummaryDto>(
      withCommittee('/summary', committeeId),
    )
    return response.data
  },

  async getSettings(committeeId: string): Promise<CollectionSettingsDto> {
    const response = await financeApi.get<CollectionSettingsDto>(
      withCommittee('/settings', committeeId),
    )
    return response.data
  },

  async saveSettings(payload: CollectionSettingsPayload): Promise<CollectionSettingsDto> {
    const response = await financeApi.put<CollectionSettingsDto>('/settings', payload)
    return response.data
  },
}
