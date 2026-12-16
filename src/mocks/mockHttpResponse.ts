export interface MockHttpResponse {
  __mockHttpResponse: true
  status: number
  data: unknown
}

export const mockHttpResponse = (status: number, data: unknown): MockHttpResponse => ({
  __mockHttpResponse: true,
  status,
  data,
})

export const isMockHttpResponse = (value: unknown): value is MockHttpResponse =>
  typeof value === 'object' &&
  value !== null &&
  '__mockHttpResponse' in value &&
  (value as MockHttpResponse).__mockHttpResponse === true
