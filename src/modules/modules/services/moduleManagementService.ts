import axios from 'axios'
import { api } from '@/shared/constants'
import type {
  DeleteModuleResult,
  ModuleApiData,
  ModuleTreeNode,
  SaveModulePayload,
} from '@/core/permissions/types/module.types'
import { buildModuleTree } from '../utils/moduleTreeHelpers'

interface ApiEnvelope<T> {
  data?: T
  message?: string
  succeeded?: boolean
}

export function extractModuleApiError(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { errorValue?: string; detail?: string; message?: string }
      | undefined
    return data?.errorValue || data?.detail || data?.message || fallback
  }
  return fallback
}

export const moduleManagementService = {
  async fetchModules(includeInactive = true): Promise<ModuleApiData[]> {
    const response = await api.get<ApiEnvelope<ModuleApiData[]>>('/modules', {
      params: { includeInactive },
    })
    return response.data?.data ?? []
  },

  async fetchModuleTree(includeInactive = true): Promise<ModuleTreeNode[]> {
    const modules = await this.fetchModules(includeInactive)
    return buildModuleTree(modules)
  },

  async fetchAllModules(includeInactive = true): Promise<ModuleApiData[]> {
    return this.fetchModules(includeInactive)
  },

  async createModule(
    payload: SaveModulePayload,
  ): Promise<{ data: ModuleApiData; message: string }> {
    const response = await api.post<ApiEnvelope<ModuleApiData>>('/modules', payload)
    return {
      data: response.data?.data as ModuleApiData,
      message: response.data?.message || 'Module created successfully.',
    }
  },

  async updateModule(
    moduleId: string,
    payload: SaveModulePayload,
  ): Promise<{ data: ModuleApiData; message: string }> {
    const response = await api.put<ApiEnvelope<ModuleApiData>>(`/modules/${moduleId}`, payload)
    return {
      data: response.data?.data as ModuleApiData,
      message: response.data?.message || 'Module updated successfully.',
    }
  },

  async toggleModuleStatus(
    moduleId: string,
    status: boolean,
  ): Promise<{ data: ModuleApiData; message: string }> {
    const response = await api.put<ApiEnvelope<ModuleApiData>>(`/modules/${moduleId}/status`, {
      status,
    })
    return {
      data: response.data?.data as ModuleApiData,
      message: response.data?.message || 'Module status updated successfully.',
    }
  },

  async deleteModule(moduleId: string): Promise<DeleteModuleResult> {
    const response = await api.delete<DeleteModuleResult>(`/modules/${moduleId}`)
    return {
      message: response.data?.message || 'Module deleted successfully.',
      deletedModuleCount: response.data?.deletedModuleCount ?? 1,
      removedPermissionCount: response.data?.removedPermissionCount ?? 0,
    }
  },
}
