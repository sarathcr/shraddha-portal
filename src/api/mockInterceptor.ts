import type { AxiosInstance } from 'axios'
import { AxiosError, AxiosHeaders } from 'axios'

/** Mock API adapter for development / in-flight backend features (`VITE_USE_MOCK_API=true`). */
export const setupMockInterceptor = (instance: AxiosInstance): void => {
  if (import.meta.env.DEV && import.meta.env.VITE_USE_MOCK_API === 'true') {
    instance.interceptors.request.use(async (config) => {
      // Imported here so production builds drop the mock registry and every fixture
      const { isMockHttpResponse, matchMockRoute } = await import('@/mocks/mockRegistry')
      const requestUrl = config.url ?? ''
      const mockUrl = instance.defaults.baseURL?.endsWith('/api/authorization')
        ? `/authorization${requestUrl}`
        : instance.defaults.baseURL?.endsWith('/api/committee')
          ? `/committee${requestUrl}`
          : requestUrl
      const mockData = await matchMockRoute(mockUrl, config.method, config.data)
      if (mockData !== undefined) {
        config.adapter = async (cfg) => {
          const response = {
            data: isMockHttpResponse(mockData) ? mockData.data : mockData,
            status: isMockHttpResponse(mockData) ? mockData.status : 200,
            statusText: isMockHttpResponse(mockData) && mockData.status >= 400 ? 'Error' : 'OK',
            headers: new AxiosHeaders(),
            config: cfg,
          }
          if (response.status >= 400) {
            const responseMessage =
              typeof response.data === 'object' &&
              response.data !== null &&
              'message' in response.data
                ? String(response.data.message)
                : response.statusText
            throw new AxiosError(
              responseMessage,
              AxiosError.ERR_BAD_REQUEST,
              cfg,
              undefined,
              response,
            )
          }
          return response
        }
      }
      return config
    })
  }
}
