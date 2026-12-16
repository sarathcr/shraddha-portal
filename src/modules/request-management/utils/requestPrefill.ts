import type {
  CreateStagePayload,
  RequestDto,
} from '@/modules/request-management/types/request.types'

export interface PrefilledFlow {
  stages: CreateStagePayload[]
  /** Set when a stage had to be dropped because its approver now holds Stage 1 */
  notice: string | null
}

/**
 * Stage 1 always comes from the default flow, since the President may have changed. Later stages
 * come from the request, except one held by that President, who cannot approve twice.
 */
export function toEditStages(
  firstStage: CreateStagePayload,
  request: Pick<RequestDto, 'stages'>,
): PrefilledFlow {
  const later = request.stages.filter((s) => s.sequence > 1)
  const dropped = later.find((s) => s.approverUserId === firstStage.approverUserId)
  const kept = later
    .filter((s) => s !== dropped)
    .map((s, index) => ({
      sequence: index + 2,
      title: s.title,
      approverUserId: s.approverUserId,
      approverName: s.approverName,
      approverEmail: s.approverEmail,
    }))
  const notice = dropped
    ? `${firstStage.approverName} is now the Committee President, so the "${dropped.title}" stage was removed.`
    : null
  return { stages: [firstStage, ...kept], notice }
}
