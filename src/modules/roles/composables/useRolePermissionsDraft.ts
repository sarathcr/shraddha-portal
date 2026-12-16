import { ref, type Ref } from 'vue'
import type { ModulePermission, Role } from '@/modules/roles/types/role.types'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import { useAppToast } from '@/shared/composables/useAppToast'
import { groupRolePermissions } from '../utils/rolePermissionHelpers'

const standardPermissionOptions = ['READ', 'CREATE', 'UPDATE', 'DELETE']

export const EMPTY_MODULE_SELECTION_MESSAGE = 'At least one module needs to be selected.'
const EDIT_ROLE_FALLBACK_MESSAGE = 'Failed to edit role.'

export function getPermissionOptions(permissions: string[]): string[] {
  return [...new Set([...standardPermissionOptions, ...permissions.map((p) => p.toUpperCase())])]
}

type PermissionStore = ReturnType<typeof usePermissionStore>
type PermissionDraft = Record<string, string[]>
type AppToast = ReturnType<typeof useAppToast>

interface PermissionDraftEntry {
  moduleId: string
  moduleName: string
  parentModuleId: number | null
  parentModuleName: string | null
  permissions: string[]
}

function orderModulesHierarchically(entries: PermissionDraftEntry[]): PermissionDraftEntry[] {
  const entryIds = new Set(entries.map((e) => e.moduleId))
  const byParent = new Map<string, PermissionDraftEntry[]>()
  const roots: PermissionDraftEntry[] = []

  for (const entry of entries) {
    if (entry.parentModuleId != null && entryIds.has(String(entry.parentModuleId))) {
      const key = String(entry.parentModuleId)
      const list = byParent.get(key) ?? []
      list.push(entry)
      byParent.set(key, list)
    } else {
      roots.push(entry)
    }
  }

  const ordered: PermissionDraftEntry[] = []
  const appendRecursive = (item: PermissionDraftEntry): void => {
    ordered.push(item)
    for (const child of byParent.get(item.moduleId) ?? []) {
      appendRecursive(child)
    }
  }

  for (const root of roots) {
    appendRecursive(root)
  }

  return ordered
}

/** Builds a role's permission draft from its saved `modulePermissions`. */
function createPermissionDraft(store: PermissionStore, role: Role): PermissionDraft {
  return Object.fromEntries([
    ...store.availableModules.map((m) => [String(m.id), []] as const),
    ...(role.modulePermissions ?? []).map(
      (m) => [String(m.moduleId), m.permissions.map((p) => p.toUpperCase())] as const,
    ),
  ])
}

function normalizeDraft(draft: PermissionDraft): string {
  return JSON.stringify(
    Object.entries(draft)
      .filter(([, values]) => values.length)
      .map(([modId, values]) => [modId, [...values].sort()])
      .sort(([left], [right]) => String(left).localeCompare(String(right))),
  )
}

function toModulePermissions(draft: PermissionDraft): ModulePermission[] {
  return Object.entries(draft)
    .filter(([, p]) => p.length > 0)
    .map(([moduleId, permissions]) => ({ moduleId, permissions }))
}

function buildRolePermissionModules(
  store: PermissionStore,
  role: Role,
  roleDraft: PermissionDraft | undefined,
): PermissionDraftEntry[] {
  const formatted = groupRolePermissions(role.modulePermissions, store.moduleIdToNameMap)
  const names = new Map(
    formatted.map((m, idx) => [String(role.modulePermissions[idx]?.moduleId), m.moduleName]),
  )
  const moduleMetaById = new Map(store.availableModules.map((m) => [String(m.id), m]))
  const draft: PermissionDraft = {
    ...Object.fromEntries(store.availableModules.map((m) => [String(m.id), []])),
    ...(roleDraft ?? createPermissionDraft(store, role)),
  }

  const entries = Object.entries(draft).map(([moduleId, permissions]) => {
    const meta = moduleMetaById.get(moduleId)
    const parentId = meta?.parentModuleId ?? null
    const parentName =
      meta?.parentModuleName ||
      (parentId != null ? store.moduleIdToNameMap[String(parentId)] : null) ||
      null

    return {
      moduleId,
      moduleName:
        names.get(moduleId) || store.moduleIdToNameMap[moduleId] || `Module ID ${moduleId}`,
      parentModuleId: parentId,
      parentModuleName: parentName,
      permissions,
    }
  })

  return orderModulesHierarchically(entries)
}

function showError(toast: AppToast, detail: string): void {
  toast.add({ severity: 'error', summary: 'Error', detail, life: 3000 })
}

/** Calls `editRole`, treating a thrown error the same as a `false` result. */
async function tryEditRole(
  editRole: (role: Role) => Promise<boolean>,
  role: Role,
  toast: AppToast,
): Promise<boolean> {
  try {
    return await editRole(role)
  } catch (error) {
    console.error('Error saving role permissions:', error)
    showError(toast, EDIT_ROLE_FALLBACK_MESSAGE)
    return false
  }
}

interface DraftState {
  store: PermissionStore
  toast: AppToast
  drafts: Ref<Record<string, PermissionDraft>>
  savingRoleId: Ref<string | null>
}

function draftDiffers(store: PermissionStore, role: Role, draft?: PermissionDraft): boolean {
  return !!draft && normalizeDraft(draft) !== normalizeDraft(createPermissionDraft(store, role))
}

/** Discards a role's unsaved edits so it shows its last saved permissions again. */
function resetDraft({ store, drafts }: DraftState, role: Role): void {
  drafts.value[role.id] = createPermissionDraft(store, role)
}

/**
 * Validates and saves one role's draft. When no module is selected, or the save fails,
 * the role's draft goes back to its last saved permissions.
 */
async function saveDraft(
  state: DraftState,
  editRole: (role: Role) => Promise<boolean>,
  role: Role,
): Promise<void> {
  const { store, toast, drafts, savingRoleId } = state
  const draft = drafts.value[role.id]
  if (!draft || !draftDiffers(store, role, draft)) return
  if (!Object.values(draft).some((permissions) => permissions.length > 0)) {
    showError(toast, EMPTY_MODULE_SELECTION_MESSAGE)
    resetDraft(state, role)
    return
  }
  if (savingRoleId.value) return

  savingRoleId.value = role.id
  const modulePermissions = toModulePermissions(draft)
  const updatedRole: Role = { ...role, modulePermissions }
  try {
    if (!(await tryEditRole(editRole, updatedRole, toast))) {
      resetDraft(state, role)
      return
    }
    drafts.value[role.id] = createPermissionDraft(store, updatedRole)
  } finally {
    savingRoleId.value = null
  }
}

export function useRolePermissionsDraft(
  editRole: (role: Role) => Promise<boolean>,
  canUpdate: { value: boolean },
) {
  const state: DraftState = {
    store: usePermissionStore(),
    toast: useAppToast(),
    drafts: ref<Record<string, PermissionDraft>>({}),
    savingRoleId: ref<string | null>(null),
  }
  const { store, drafts } = state

  const setRoleModulePermissions = (roleId: string, moduleId: string, permissions: string[]) => {
    const roleDraft = drafts.value[roleId]
    if (roleDraft) roleDraft[moduleId] = permissions
  }

  const initializePermissionDraft = (role: Role): void => {
    drafts.value[role.id] = { ...createPermissionDraft(store, role), ...drafts.value[role.id] }
  }

  const saveRolePermissions = async (role: Role): Promise<void> => {
    if (canUpdate.value) await saveDraft(state, editRole, role)
  }

  return {
    permissionDrafts: drafts,
    savingPermissionsRoleId: state.savingRoleId,
    getRolePermissionModules: (role: Role) =>
      buildRolePermissionModules(store, role, drafts.value[role.id]),
    permissionsChanged: (role: Role): boolean => draftDiffers(store, role, drafts.value[role.id]),
    setRoleModulePermissions,
    initializePermissionDraft,
    resetPermissionDraft: (role: Role): void => resetDraft(state, role),
    saveRolePermissions,
  }
}
