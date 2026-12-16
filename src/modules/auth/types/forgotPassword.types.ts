/**
 * Types and DTOs for Forgot Password & Reset Password Flow
 * Derived from shraddha-specs (contracts.auth.forgot-password / Redmine #485112)
 */

export interface ForgotPasswordPayload {
  email: string
}

export interface ForgotPasswordResponse {
  message: string
}

export interface VerifyTokenResponse {
  isValid: boolean
  message?: string
}

export interface ResetPasswordPayload {
  email: string
  token: string
  newPassword: string
  confirmPassword: string
}

export interface ResetPasswordResponse {
  message: string
}
