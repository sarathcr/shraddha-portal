import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useRequestTypeActions } from '../composables/useRequestTypeActions'
import { requestTypeService } from '../services/requestTypeService'
import type { RequestType } from '../types/requestType.types'

const add = vi.fn()
vi.mock('@/shared/composables/useAppToast', () => ({ useAppToast: () => ({ add }) }))
vi.mock('../services/requestTypeService', () => ({
  requestTypeService: {
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    updateStatus: vi.fn(),
  },
}))

const svc = requestTypeService as unknown as Record<string, ReturnType<typeof vi.fn>>
const row = { id: 1, name: 'A1', isActive: true } as RequestType
const payload = { name: 'A1', description: null, requiresEventLogistics: false, isActive: true }

describe('useRequestTypeActions', () => {
  const reload = vi.fn()
  beforeEach(() => vi.clearAllMocks())

  it('creates, toasts and reloads', async () => {
    svc.create.mockResolvedValue({ message: 'ok' })
    const a = useRequestTypeActions(reload)
    expect(await a.save(payload)).toBe(true)
    expect(reload).toHaveBeenCalled()
    expect(add).toHaveBeenCalledWith(expect.objectContaining({ severity: 'success', detail: 'ok' }))
  })
  it('keeps the error for the form when save fails (e.g. duplicate name)', async () => {
    svc.update.mockRejectedValue(new Error('name exists'))
    const a = useRequestTypeActions(reload)
    expect(await a.save(payload, 1)).toBe(false)
    expect(svc.update).toHaveBeenCalledWith(1, payload)
    expect(a.saveError.value).toBe('name exists')
    expect(reload).not.toHaveBeenCalled()
  })
  it('does not reload when delete is rejected', async () => {
    svc.remove.mockRejectedValue(new Error('in use'))
    const a = useRequestTypeActions(reload)
    expect(await a.remove(row)).toBe(false)
    expect(reload).not.toHaveBeenCalled()
  })
  it('updates row on status success and reverts on failure', async () => {
    const a = useRequestTypeActions(reload)
    svc.updateStatus.mockResolvedValueOnce({ message: 'ok' })
    await a.toggleStatus(row, false)
    expect(row.isActive).toBe(false)
    svc.updateStatus.mockRejectedValueOnce(new Error('nope'))
    await a.toggleStatus(row, true)
    expect(row.isActive).toBe(false)
  })
})
