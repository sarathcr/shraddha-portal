import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useResetPassword } from './useResetPassword'
import { ForgotPasswordService } from '../services/forgotPasswordService'

const mockRoute = {
  query: {
    token: 'test-token-123',
    email: 'user@shraddha.com',
  },
}

const mockRouter = {
  push: vi.fn(),
}

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => mockRouter,
}))

vi.mock('../services/forgotPasswordService', () => ({
  ForgotPasswordService: {
    verifyResetToken: vi.fn(),
    resetPassword: vi.fn(),
  },
}))

describe('useResetPassword Composable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = {
      token: 'test-token-123',
      email: 'user@shraddha.com',
    }
  })

  it('rejects missing token or email in query parameters', async () => {
    mockRoute.query = { token: '', email: '' }
    const { isTokenValid, tokenError, verifyToken } = useResetPassword()
    await verifyToken()

    expect(isTokenValid.value).toBe(false)
    expect(tokenError.value).toContain('invalid or incomplete')
    expect(ForgotPasswordService.verifyResetToken).not.toHaveBeenCalled()
  })

  it('verifies valid token on query successfully', async () => {
    vi.mocked(ForgotPasswordService.verifyResetToken).mockResolvedValueOnce({
      isValid: true,
    })

    const { isTokenValid, verifyToken } = useResetPassword()
    await verifyToken()

    expect(isTokenValid.value).toBe(true)
    expect(ForgotPasswordService.verifyResetToken).toHaveBeenCalledWith(
      'test-token-123',
      'user@shraddha.com',
    )
  })

  it('handles expired token response', async () => {
    vi.mocked(ForgotPasswordService.verifyResetToken).mockResolvedValueOnce({
      isValid: false,
      message: 'Token has expired',
    })

    const { isTokenValid, tokenError, verifyToken } = useResetPassword()
    await verifyToken()

    expect(isTokenValid.value).toBe(false)
    expect(tokenError.value).toBe('Token has expired')
  })

  it('validates password matching and minimum length', () => {
    const { newPassword, confirmPassword, passwordError, validatePasswords } = useResetPassword()

    // Empty password
    newPassword.value = ''
    expect(validatePasswords()).toBe(false)
    expect(passwordError.value).toBe('Please enter a new password')

    // Short password
    newPassword.value = '123'
    expect(validatePasswords()).toBe(false)
    expect(passwordError.value).toBe('Password must be at least 6 characters long')

    // Mismatched passwords
    newPassword.value = 'password123'
    confirmPassword.value = 'differentPassword'
    expect(validatePasswords()).toBe(false)
    expect(passwordError.value).toBe('Passwords do not match')

    // Matching passwords
    confirmPassword.value = 'password123'
    expect(validatePasswords()).toBe(true)
    expect(passwordError.value).toBe('')
  })

  it('successfully submits valid password reset', async () => {
    vi.mocked(ForgotPasswordService.verifyResetToken).mockResolvedValueOnce({ isValid: true })
    vi.mocked(ForgotPasswordService.resetPassword).mockResolvedValueOnce({
      message: 'Password reset successfully.',
    })

    const { newPassword, confirmPassword, isResetSuccess, verifyToken, handleResetPassword } =
      useResetPassword()

    await verifyToken()

    newPassword.value = 'Secret@123'
    confirmPassword.value = 'Secret@123'

    const success = await handleResetPassword()
    expect(success).toBe(true)
    expect(isResetSuccess.value).toBe(true)
    expect(ForgotPasswordService.resetPassword).toHaveBeenCalledWith({
      email: 'user@shraddha.com',
      token: 'test-token-123',
      newPassword: 'Secret@123',
      confirmPassword: 'Secret@123',
    })
  })

  it('handles token verification network failure', async () => {
    vi.mocked(ForgotPasswordService.verifyResetToken).mockRejectedValueOnce({
      response: { data: { message: 'Network token verification error' } },
    })

    const { isTokenValid, tokenError, verifyToken } = useResetPassword()
    await verifyToken()

    expect(isTokenValid.value).toBe(false)
    expect(tokenError.value).toBe('Network token verification error')
  })

  it('prevents reset submission if passwords are invalid', async () => {
    const { newPassword, confirmPassword, handleResetPassword } = useResetPassword()
    newPassword.value = '123'
    confirmPassword.value = '123'

    const success = await handleResetPassword()
    expect(success).toBe(false)
  })

  it('handles password reset submission API failure', async () => {
    vi.mocked(ForgotPasswordService.resetPassword).mockRejectedValueOnce({
      response: { data: { message: 'Reset token invalid or expired' } },
    })

    const { newPassword, confirmPassword, isTokenValid, passwordError, handleResetPassword } =
      useResetPassword()

    isTokenValid.value = true
    newPassword.value = 'Secret@123'
    confirmPassword.value = 'Secret@123'

    const success = await handleResetPassword()
    expect(success).toBe(false)
    expect(passwordError.value).toBe('Reset token invalid or expired')
  })
})
