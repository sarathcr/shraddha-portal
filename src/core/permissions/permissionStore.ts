import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { UserPermission, Permission } from '@/core/permissions/permission.types'
import type { ModuleApiData } from '@/core/permissions/types/module.types'
import type { LivePermissionsDto } from '@/core/permissions/types/livePermissions.types'
import { createApi } from '@/api/httpClient'
import { SECURITY_API_BASE_URL } from '@/api/apiConfig'
import { useAuthStore } from '@/core/auth/authStore'

export interface MenuApiResponseItem {
  roleId: string
  role: string
  moduleId: string
  module?: string
  parentModuleId?: number | null
  read?: boolean
  create?: boolean
  update?: boolean
  delete?: boolean
  permissions?: unknown[]
}

const api = createApi(SECURITY_API_BASE_URL)

const PERMISSION_KEYS = new Set<Permission>([
  'READ',
  'CREATE',
  'UPDATE',
  'DELETE',
  'APPROVEREJECT',
  'MANAGE',
])

function normalizePermissionKey(value: unknown): Permission | null {
  if (typeof value !== 'string') return null
  const key = value.replace(/[\s_-]+/g, '').toUpperCase() as Permission
  return PERMISSION_KEYS.has(key) ? key : null
}

function parseNestedPermissions(rawPerms: unknown[]): Permission[] {
  const perms: Permission[] = []
  for (const p of rawPerms) {
    if (typeof p === 'string') {
      const key = normalizePermissionKey(p)
      if (key) perms.push(key)
    } else if (
      p &&
      typeof p === 'object' &&
      'permission' in p &&
      typeof (p as { permission: unknown }).permission === 'string'
    ) {
      const key = normalizePermissionKey((p as { permission: unknown }).permission)
      if (key) perms.push(key)
    }
  }
  return [...new Set(perms)]
}

function parseNestedModuleItem(role: string, rawModItem: unknown): UserPermission | null {
  if (!rawModItem || typeof rawModItem !== 'object') return null
  const modItem = rawModItem as Record<string, unknown>
  const perms = Array.isArray(modItem.permissions)
    ? parseNestedPermissions(modItem.permissions)
    : []
  const moduleName = modItem.module ?? modItem.moduleName
  const moduleId = modItem.moduleId != null ? String(modItem.moduleId) : undefined
  if ((typeof moduleName !== 'string' || !moduleName.trim()) && !moduleId) return null
  return {
    role,
    module:
      typeof moduleName === 'string' && moduleName.trim()
        ? moduleName.trim()
        : `Module ID ${moduleId}`,
    ...(moduleId ? { moduleId } : {}),
    ...('parentModuleId' in modItem
      ? { parentModuleId: modItem.parentModuleId == null ? null : Number(modItem.parentModuleId) }
      : {}),
    permissions: perms,
  }
}

function parsePermissionRecord(
  role: string,
  item: Record<string, unknown>,
  permissions: Permission[],
): UserPermission | null {
  const moduleName = item.module ?? item.moduleName
  const moduleId = item.moduleId != null ? String(item.moduleId) : undefined
  if ((typeof moduleName !== 'string' || !moduleName.trim()) && !moduleId) return null

  return {
    role,
    module:
      typeof moduleName === 'string' && moduleName.trim()
        ? moduleName.trim()
        : `Module ID ${moduleId}`,
    ...(moduleId ? { moduleId } : {}),
    ...('parentModuleId' in item
      ? { parentModuleId: item.parentModuleId == null ? null : Number(item.parentModuleId) }
      : {}),
    permissions: [...new Set(permissions)],
  }
}

function parseStructureItem(item: Record<string, unknown>): UserPermission[] {
  const role = String(item.role ?? item.roleName ?? '')
  if (Array.isArray(item.modulePermissions)) {
    const list: UserPermission[] = []
    for (const raw of item.modulePermissions) {
      const parsed = parseNestedModuleItem(role, raw)
      if (parsed) list.push(parsed)
    }
    return list
  }
  const booleanPermissions: [string, Permission][] = [
    ['read', 'READ'],
    ['create', 'CREATE'],
    ['update', 'UPDATE'],
    ['delete', 'DELETE'],
    ['approveReject', 'APPROVEREJECT'],
    ['manage', 'MANAGE'],
  ]
  const hasBooleanPermissions = booleanPermissions.some(([key]) => key in item)
  if (hasBooleanPermissions || Array.isArray(item.permissions)) {
    const perms = Array.isArray(item.permissions) ? parseNestedPermissions(item.permissions) : []
    for (const [key, permission] of booleanPermissions) {
      if (item[key] === true) perms.push(permission)
    }
    const parsed = parsePermissionRecord(role, item, perms)
    return parsed ? [parsed] : []
  }
  return []
}

export function normalizePermissions(permissions: unknown[]): UserPermission[] {
  if (!Array.isArray(permissions)) return []
  const normalized: UserPermission[] = []
  for (const rawItem of permissions) {
    if (rawItem && typeof rawItem === 'object') {
      normalized.push(...parseStructureItem(rawItem as Record<string, unknown>))
    }
  }
  return normalized
}

export const usePermissionStore = defineStore(
  'permission',
  () => {
    const userPermissions = ref<UserPermission[]>([])
    const userRoles = ref<string[]>([])
    const availableModules = ref<ModuleApiData[]>([])

    function setPermissions(permissions: unknown[]): void {
      const normalized = normalizePermissions(permissions).map((permission) =>
        withParentModule(permission),
      )
      userPermissions.value = normalized
      const roles = Array.from(new Set(normalized.map((p) => p.role).filter(Boolean)))
      userRoles.value = roles
    }

    const moduleIdToNameMap = computed((): Record<string, string> => {
      const map: Record<string, string> = {}
      for (const m of availableModules.value) {
        map[m.id] = m.module
      }
      return map
    })

    function setAvailableModules(modules: ModuleApiData[]): void {
      availableModules.value = Array.isArray(modules) ? modules : []
      userPermissions.value = userPermissions.value.map((permission) =>
        withParentModule(permission),
      )
    }

    function clearPermissions(): void {
      userPermissions.value = []
      availableModules.value = []
      userRoles.value = []
    }

    async function fetchAvailableModules(force = false): Promise<ModuleApiData[]> {
      if (!force && availableModules.value.length > 0) {
        return availableModules.value
      }
      try {
        const response = await api.get<{ data?: ModuleApiData[] }>('/modules')
        const data: ModuleApiData[] = response.data?.data || []
        setAvailableModules(data)
        return data
      } catch (error) {
        console.error('Permission Store: Failed to fetch available modules:', error)
        return availableModules.value
      }
    }

    async function fetchUserPermissions(): Promise<void> {
      try {
        const authStore = useAuthStore()
        if (!authStore.accessToken) return

        const response = await api.get<MenuApiResponseItem[]>('/menu')
        if (response.data && Array.isArray(response.data)) {
          setPermissions(response.data)
        }
      } catch (error) {
        console.warn('Unable to fetch additional menu permissions:', error)
      }
    }

    const toModuleKey = (name: string | undefined): string =>
      (name || '').replace(/\s+/g, '').toLowerCase()

    /** Resolve IDs and parent scope from the canonical module catalog when `/menu` omits them. */
    function withParentModule(
      permission: UserPermission,
      catalog: ModuleApiData[] = availableModules.value,
    ): UserPermission {
      const catalogMod = catalog.find((module) =>
        permission.moduleId
          ? String(module.id) === permission.moduleId
          : toModuleKey(module.module) === toModuleKey(permission.module),
      )
      if (!catalogMod) return permission
      return {
        ...permission,
        module: catalogMod.module,
        moduleId: String(catalogMod.id),
        parentModuleId:
          catalogMod.parentModuleId == null
            ? null
            : Number(permission.parentModuleId ?? catalogMod.parentModuleId),
      }
    }

    /**
     * Reloads the signed-in user's grants and the module catalog from the server, so role or
     * permission changes apply without logging out. Nothing is applied unless both `/menu` and
     * `/modules` succeed. `roles` (e.g. from `/auth/permissions`) replaces the session roles;
     * without it the roles are taken from the grants. Returns false if the reload failed.
     */
    async function refreshUserPermissions(roles?: string[]): Promise<boolean> {
      const authStore = useAuthStore()
      if (!authStore.accessToken) return false
      try {
        const [menuResponse, modulesResponse] = await Promise.all([
          api.get<MenuApiResponseItem[]>('/menu'),
          api.get<{ data?: ModuleApiData[] }>('/modules'),
        ])
        const catalog = modulesResponse.data?.data
        if (!Array.isArray(menuResponse.data) || !Array.isArray(catalog)) return false
        const normalized = normalizePermissions(menuResponse.data).map((permission) =>
          withParentModule(permission, catalog),
        )
        availableModules.value = catalog
        userPermissions.value = normalized
        // Replace roles even when empty, so a removed role doesn't linger in the session
        userRoles.value = Array.isArray(roles)
          ? [...new Set(roles.filter(Boolean))]
          : Array.from(new Set(normalized.map((p) => p.role).filter(Boolean)))
        return true
      } catch (error) {
        console.warn('Unable to refresh user permissions:', error)
        return false
      }
    }

    /**
     * Applies the grants from `/auth/permissions` (`{ module, actions }[]` plus `roles`) and
     * reloads the module catalog, so IDs and parent scope resolve. Nothing is applied unless
     * `/modules` succeeds. Returns false if the catalog reload failed.
     */
    async function applyLivePermissions(
      live: Pick<LivePermissionsDto, 'roles' | 'permissions'>,
    ): Promise<boolean> {
      try {
        const modulesResponse = await api.get<{ data?: ModuleApiData[] }>('/modules')
        const catalog = modulesResponse.data?.data
        if (!Array.isArray(catalog)) return false
        const roles = Array.isArray(live.roles) ? [...new Set(live.roles.filter(Boolean))] : []
        const role = roles.join(', ')
        const grants = (Array.isArray(live.permissions) ? live.permissions : []).map((item) => ({
          role,
          module: item?.module,
          permissions: Array.isArray(item?.actions) ? item.actions : [],
        }))
        availableModules.value = catalog
        userPermissions.value = normalizePermissions(grants).map((permission) =>
          withParentModule(permission, catalog),
        )
        // Replace roles even when empty, so a removed role doesn't linger in the session
        userRoles.value = roles
        return true
      } catch (error) {
        console.warn('Unable to apply refreshed permissions:', error)
        return false
      }
    }

    return {
      userPermissions,
      userRoles,
      availableModules,
      moduleIdToNameMap,
      setPermissions,
      setAvailableModules,
      fetchAvailableModules,
      clearPermissions,
      fetchUserPermissions,
      refreshUserPermissions,
      applyLivePermissions,
    }
  },
  {
    persist: true,
  },
)
