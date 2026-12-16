import { defineStore } from 'pinia'
import { ref } from 'vue'

/** What the full-screen global loader shows. */
export interface GlobalLoaderOptions {
  title: string
  /** PrimeIcons class shown inside the spinning ring */
  icon?: string
  /** When set (ms), the progress bar fills once; otherwise it loops */
  progressDuration?: number
  /** Show the progress bar (default true) */
  showProgress?: boolean
}

export interface RunWithGlobalLoaderConfig {
  /** Keep the loader up at least this long (ms) so it never just flashes. Skipped for reduced motion. */
  minDuration?: number
  /**
   * `parallel` (default): the task starts at once; the loader stays for whichever is longer.
   * `after`: the task starts only once `minDuration` has passed, e.g. sign-out, where the
   * session must stay intact until the animation has played.
   */
  timing?: 'parallel' | 'after'
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export const useLoaderStore = defineStore('loader', () => {
  // Inline/section loading flag (used by simulateApiCall); does not show the global overlay
  const isLoading = ref<boolean>(false)

  // Full-screen global loader rendered by <GlobalLoader /> in App.vue
  const globalLoader = ref<GlobalLoaderOptions | null>(null)

  function startLoading(): void {
    isLoading.value = true
  }

  function stopLoading(): void {
    isLoading.value = false
  }

  function showGlobalLoader(options: GlobalLoaderOptions): void {
    globalLoader.value = { ...options }
  }

  function hideGlobalLoader(): void {
    globalLoader.value = null
  }

  /** Shows the global loader while `task` runs and always hides it afterwards, even on error. */
  async function runWithGlobalLoader<T>(
    options: GlobalLoaderOptions,
    task: () => Promise<T>,
    { minDuration = 0, timing = 'parallel' }: RunWithGlobalLoaderConfig = {},
  ): Promise<T> {
    const hold = prefersReducedMotion() ? 0 : minDuration
    showGlobalLoader(options)
    try {
      if (timing === 'after') {
        await wait(hold)
        return await task()
      }
      // A failing task rejects at once, so errors are never delayed by the minimum hold
      const [result] = await Promise.all([task(), wait(hold)])
      return result
    } finally {
      hideGlobalLoader()
    }
  }

  return {
    isLoading,
    globalLoader,
    startLoading,
    stopLoading,
    showGlobalLoader,
    hideGlobalLoader,
    runWithGlobalLoader,
  }
})

export async function simulateApiCall<T>(fn: () => Promise<T>, delay = 300): Promise<T> {
  const store = useLoaderStore()
  store.startLoading()
  try {
    if (delay > 0) await new Promise((res) => setTimeout(res, delay))
    return await fn()
  } finally {
    store.stopLoading()
  }
}
