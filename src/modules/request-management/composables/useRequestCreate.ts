import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAppToast } from '@/shared/composables/useAppToast'
import { requestService } from '@/modules/request-management/services/requestService'
import { getApiErrorMessage } from '@/modules/request-management/utils/apiError'
import { useRequestForm } from './useRequestForm'

export function useRequestCreate() {
  const router = useRouter()
  const toast = useAppToast()
  const form = useRequestForm({ disallowPast: true })
  const isSubmitting = ref(false)

  const showToast = (severity: 'success' | 'error', summary: string, detail: string): void => {
    try {
      toast.add({ severity, summary, detail, life: severity === 'error' ? 4000 : 3000 })
    } catch {
      // Toast optional
    }
  }

  const onSubmit = async (): Promise<void> => {
    if (!form.isReady.value || isSubmitting.value) return
    if (!form.validate()) return
    isSubmitting.value = true
    try {
      await requestService.createRequest(form.toDto())
      showToast('success', 'Success', 'Request submitted successfully')
      await router.push('/requests')
    } catch (err) {
      console.error('Failed to create request', err)
      const fallback = 'Failed to submit request. Please try again.'
      showToast('error', 'Error', getApiErrorMessage(err, fallback))
    } finally {
      isSubmitting.value = false
    }
  }

  return {
    ...form,
    form,
    isSubmitting,
    onSubmit,
    onCancel: () => router.push('/requests'),
  }
}
