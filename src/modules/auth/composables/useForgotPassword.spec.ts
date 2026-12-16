import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useForgotPassword } from './useForgotPassword'
import { ForgotPasswordService } from '../services/forgotPasswordService'

vi.mock('../services/forgotPasswordService', () => ({
  ForgotPasswordService: {
    forgotPassword: vi.fn(),
  },
}))

describe('useForgotPassword Composable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  it('initializes with default values', () => {
    const { email, error, isLoading, isSubmitted, cooldownSeconds } = useForgotPassword()
    expect(email.value).toBe('')
    expect(error.value).toBe('')
    expect(isLoading.value).toBe(false)
    expect(isSubmitted.value).toBe(false)
    expect(cooldownSeconds.value).toBe(0)
  })

  it('rejects empty email', async () => {
    const { email, error, validateEmail, handleForgotPassword } = useForgotPassword()
    email.value = '   '
    expect(validateEmail()).toBe(false)
    expect(error.value).toBe('Please enter your email address')

    const result = await handleForgotPassword()
    expect(result).toBe(false)
    expect(ForgotPasswordService.forgotPassword).not.toHaveBeenCalled()
  })

  it('rejects invalid email formats', async () => {
    const { email, error, validateEmail } = useForgotPassword()
    email.value = 'not-an-email'
    expect(validateEmail()).toBe(false)
    expect(error.value).toBe('Please enter a valid email address')
  })

  it('successfully submits valid email and starts 60s cooldown timer', async () => {
    vi.mocked(ForgotPasswordService.forgotPassword).mockResolvedValueOnce({
      message: 'Email sent',
    })

    const { email, isSubmitted, cooldownSeconds, handleForgotPassword } = useForgotPassword()
    email.value = 'user@shraddha.com'

    const success = await handleForgotPassword()
    expect(success).toBe(true)
    expect(ForgotPasswordService.forgotPassword).toHaveBeenCalledWith({
      email: 'user@shraddha.com',
    })
    expect(isSubmitted.value).toBe(true)
    expect(cooldownSeconds.value).toBe(60)

    // Advance timer by 10 seconds
    vi.advanceTimersByTime(10000)
    expect(cooldownSeconds.value).toBe(50)

    // Advance remaining time and trigger interval cleanup tick
    vi.advanceTimersByTime(50000)
    expect(cooldownSeconds.value).toBe(0)
    vi.advanceTimersByTime(1000)
  })

  it('prevents submission during cooldown', async () => {
    vi.mocked(ForgotPasswordService.forgotPassword).mockResolvedValueOnce({
      message: 'Email sent',
    })

    const { email, cooldownSeconds, handleForgotPassword } = useForgotPassword()
    email.value = 'user@shraddha.com'

    await handleForgotPassword()
    expect(cooldownSeconds.value).toBe(60)

    // Attempt second submission
    const secondAttempt = await handleForgotPassword()
    expect(secondAttempt).toBe(false)
    expect(ForgotPasswordService.forgotPassword).toHaveBeenCalledTimes(1)
  })

  it('handles API errors gracefully', async () => {
    vi.mocked(ForgotPasswordService.forgotPassword).mockRejectedValueOnce({
      response: { data: { message: 'Account not found or inactive' } },
    })

    const { email, error, handleForgotPassword } = useForgotPassword()
    email.value = 'unknown@shraddha.com'

    const success = await handleForgotPassword()
    expect(success).toBe(false)
    expect(error.value).toBe('Account not found or inactive')
  })
})
