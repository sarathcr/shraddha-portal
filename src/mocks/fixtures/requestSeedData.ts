import {
  MOCK_TREASURER_USER_ID,
  mockApproverUsers,
  mockRequester,
  initialRequestsPart1,
} from './requestSeedData1'
import { initialRequestsPart2 } from './requestSeedData2'

export { MOCK_TREASURER_USER_ID, mockApproverUsers, mockRequester }
export type {
  MockApprovalRecord,
  MockConcernRecord,
  MockFundTransferLink,
  MockHistoryRecord,
  MockStageRecord,
} from './requestSeedData1'

export const initialRequests = [...initialRequestsPart1, ...initialRequestsPart2]
