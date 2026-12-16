import { ref, onUnmounted, getCurrentInstance } from 'vue'
import { ForgotPasswordService } from '../services/forgotPasswordService'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function useForgotPassword() {
  const email = ref<string>('')
  const error = ref<string>('')
  const isLoading = ref<boolean>(false)
  const isSubmitted = ref<boolean>(false)
  const cooldownSeconds = ref<number>(0)
  let timerInterval: ReturnType<typeof setInterval> | null = null

  const validateEmail = (): boolean => {
    error.value = ''
    const trimmed = email.value.trim()
    if (!trimmed) {
      error.value = 'Please enter your email address'
      return false
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      error.value = 'Please enter a valid email address'
      return false
    }
    return true
  }

  const startCooldown = (seconds = 60) => {
    cooldownSeconds.value = seconds
    if (timerInterval) clearInterval(timerInterval)
    timerInterval = setInterval(() => {
      if (cooldownSeconds.value > 0) {
        cooldownSeconds.value--
      } else {
        if (timerInterval) clearInterval(timerInterval)
        timerInterval = null
      }
    }, 1000)
  }

  const handleForgotPassword = async (): Promise<boolean> => {
    if (!validateEmail() || cooldownSeconds.value > 0) {
      return false
    }

    isLoading.value = true
    try {
      await ForgotPasswordService.forgotPassword({ email: email.value.trim() })
      isSubmitted.value = true
      startCooldown(60)
      return true
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } }
      error.value = apiErr.response?.data?.message || 'Failed to request password reset'
      return false
    } finally {
      isLoading.value = false
    }
  }

  if (getCurrentInstance()) {
    onUnmounted(() => {
      if (timerInterval) {
        clearInterval(timerInterval)
      }
    })
  }

  return {
    email,
    error,
    isLoading,
    isSubmitted,
    cooldownSeconds,
    validateEmail,
    handleForgotPassword,
  }
}
