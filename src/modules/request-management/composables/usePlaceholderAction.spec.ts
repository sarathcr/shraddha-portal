import { describe, it, expect, vi, beforeEach } from 'vitest'
import { usePlaceholderAction } from './usePlaceholderAction'

const mockAddToast = vi.fn()
vi.mock('primevue/usetoast', () => ({
  useToast: () => ({ add: mockAddToast }),
}))

describe('usePlaceholderAction', () => {
  beforeEach(() => mockAddToast.mockReset())

  it('shows an informational "coming soon" toast naming the action', () => {
    usePlaceholderAction().notImplemented('Delete request')

    expect(mockAddToast).toHaveBeenCalledTimes(1)
    expect(mockAddToast).toHaveBeenCalledWith({
      severity: 'info',
      summary: 'Coming soon',
      detail: 'Delete request will be available in a future update.',
      life: 3000,
    })
  })
})
