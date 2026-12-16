import axios, { type AxiosInstance } from 'axios'
import { setupInterceptors } from '@/api/interceptors'

export const createApi = (baseURL: string): AxiosInstance => {
  const instance = axios.create({ baseURL })

  setupInterceptors(instance)

  return instance
}
