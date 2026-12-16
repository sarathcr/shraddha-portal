import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useLoaderStore } from '@/core/loader/loaderStore'

const options = { title: 'Signing you in', icon: 'pi pi-sign-in' }

describe('loaderStore global loader', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('shows and hides the global loader', () => {
    const store = useLoaderStore()
    store.showGlobalLoader(options)
    expect(store.globalLoader).toEqual(options)
    store.hideGlobalLoader()
    expect(store.globalLoader).toBeNull()
  })

  it('does not touch the inline isLoading flag', () => {
    const store = useLoaderStore()
    store.showGlobalLoader(options)
    expect(store.isLoading).toBe(false)
  })

  it('keeps the loader up for the minimum duration when the task finishes early', async () => {
    const store = useLoaderStore()
    const task = vi.fn().mockResolvedValue('done')

    const pending = store.runWithGlobalLoader(options, task, { minDuration: 1000 })
    expect(task).toHaveBeenCalledOnce()

    await vi.advanceTimersByTimeAsync(999)
    expect(store.globalLoader).not.toBeNull()

    await vi.advanceTimersByTimeAsync(1)
    await expect(pending).resolves.toBe('done')
    expect(store.globalLoader).toBeNull()
  })

  it('hides at once and rethrows when the task fails, without waiting for the minimum', async () => {
    const store = useLoaderStore()
    const pending = store.runWithGlobalLoader(
      options,
      () => Promise.reject(new Error('bad credentials')),
      { minDuration: 5000 },
    )

    await expect(pending).rejects.toThrow('bad credentials')
    expect(store.globalLoader).toBeNull()
  })

  it("with timing 'after', starts the task only once the minimum duration has passed", async () => {
    const store = useLoaderStore()
    const task = vi.fn().mockResolvedValue(undefined)

    const pending = store.runWithGlobalLoader(options, task, { minDuration: 800, timing: 'after' })
    await vi.advanceTimersByTimeAsync(799)
    expect(task).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    await pending
    expect(task).toHaveBeenCalledOnce()
    expect(store.globalLoader).toBeNull()
  })

  it('skips the minimum hold for users who prefer reduced motion', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const store = useLoaderStore()
    const task = vi.fn().mockResolvedValue(undefined)

    const pending = store.runWithGlobalLoader(options, task, { minDuration: 800, timing: 'after' })
    await vi.advanceTimersByTimeAsync(0)
    await pending

    expect(task).toHaveBeenCalledOnce()
  })
})
