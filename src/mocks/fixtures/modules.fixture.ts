import type { ModuleApiData } from '@/core/permissions/types/module.types'
import { frontendAccessControlModules } from './frontendAccessControl.fixture'

interface ModuleEnvelope<T> {
  succeeded: boolean
  message: string
  data: T
}

/** The backend module catalog (IDs match `MODULE_IDS`). */
export const mockModules: ModuleApiData[] = frontendAccessControlModules.map((module) => ({
  ...module,
}))

export const mockModulesResponse: ModuleEnvelope<ModuleApiData[]> = {
  succeeded: true,
  message: 'Modules retrieved successfully.',
  data: mockModules,
}

/** Success envelope for module create / update / status mutations; echoes the payload. */
export const mockModuleMutationResponse = (
  body: unknown,
  message: string,
): ModuleEnvelope<Partial<ModuleApiData>> => ({
  succeeded: true,
  message,
  data: (body && typeof body === 'object' ? body : {}) as Partial<ModuleApiData>,
})

export const mockModuleDeleteResponse = {
  message: 'Module deleted successfully.',
  deletedModuleCount: 1,
  removedPermissionCount: 0,
}
