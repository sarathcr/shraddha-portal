import { useAppToast } from '@/shared/composables/useAppToast'

/**
 * Shared handler for request actions that are UI only for now (Edit, Delete).
 * It shows a "coming soon" toast and makes no API call, so wiring an action later
 * only means replacing this handler at its call site.
 */
export function usePlaceholderAction() {
  const toast = useAppToast()

  const notImplemented = (action: string): void => {
    toast.add({
      severity: 'info',
      summary: 'Coming soon',
      detail: `${action} will be available in a future update.`,
      life: 3000,
    })
  }

  return { notImplemented }
}
