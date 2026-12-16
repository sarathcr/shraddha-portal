import { ref, onMounted, getCurrentInstance } from 'vue'
import { useRoute } from 'vue-router'
import { ForgotPasswordService } from '../services/forgotPasswordService'

export function useResetPassword() {
  const route = useRoute()

  const email = ref<string>('')
  const token = ref<string>('')

  const isVerifyingToken = ref<boolean>(true)
  const isTokenValid = ref<boolean>(false)
  const tokenError = ref<string>('')

  const newPassword = ref<string>('')
  const confirmPassword = ref<string>('')
  const passwordError = ref<string>('')
  const isLoading = ref<boolean>(false)
  const isResetSuccess = ref<boolean>(false)

  const verifyToken = async () => {
    isVerifyingToken.value = true
    tokenError.value = ''

    const qToken = (route.query.token as string) || ''
    const qEmail = (route.query.email as string) || ''

    token.value = qToken
    email.value = qEmail

    if (!qToken || !qEmail) {
      isTokenValid.value = false
      tokenError.value =
        'This password reset link is invalid or incomplete. Please request a new link.'
      isVerifyingToken.value = false
      return
    }

    try {
      const res = await ForgotPasswordService.verifyResetToken(qToken, qEmail)
      isTokenValid.value = res.isValid
      if (!res.isValid) {
        tokenError.value = res.message || 'This password reset link has expired or is invalid.'
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } }
      isTokenValid.value = false
      tokenError.value =
        apiErr.response?.data?.message ||
        'This password reset link has expired or is invalid. Please request a new one.'
    } finally {
      isVerifyingToken.value = false
    }
  }

  const validatePasswords = (): boolean => {
    passwordError.value = ''
    if (!newPassword.value) {
      passwordError.value = 'Please enter a new password'
      return false
    }
    if (newPassword.value.length < 6) {
      passwordError.value = 'Password must be at least 6 characters long'
      return false
    }
    if (newPassword.value !== confirmPassword.value) {
      passwordError.value = 'Passwords do not match'
      return false
    }
    return true
  }

  const handleResetPassword = async (): Promise<boolean> => {
    if (!validatePasswords() || !isTokenValid.value) {
      return false
    }

    isLoading.value = true
    try {
      await ForgotPasswordService.resetPassword({
        email: email.value,
        token: token.value,
        newPassword: newPassword.value,
        confirmPassword: confirmPassword.value,
      })
      isResetSuccess.value = true
      return true
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } } }
      passwordError.value =
        apiErr.response?.data?.message || 'Failed to reset password. Please try again.'
      return false
    } finally {
      isLoading.value = false
    }
  }

  if (getCurrentInstance()) {
    onMounted(() => {
      void verifyToken()
    })
  }

  return {
    email,
    token,
    isVerifyingToken,
    isTokenValid,
    tokenError,
    newPassword,
    confirmPassword,
    passwordError,
    isLoading,
    isResetSuccess,
    verifyToken,
    validatePasswords,
    handleResetPassword,
  }
}
