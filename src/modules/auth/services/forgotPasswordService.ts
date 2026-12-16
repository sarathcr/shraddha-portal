import { api } from '@/shared/constants'
import { encryptPassword } from '@/shared/utils/rsaEncrypt'
import type {
  ForgotPasswordPayload,
  ForgotPasswordResponse,
  VerifyTokenResponse,
  ResetPasswordPayload,
  ResetPasswordResponse,
} from '../types/forgotPassword.types'

export const ForgotPasswordService = {
  async forgotPassword(payload: ForgotPasswordPayload): Promise<ForgotPasswordResponse> {
    const res = await api.post<ForgotPasswordResponse>('/forgot-password', payload)
    return res.data
  },

  async verifyResetToken(token: string, email: string): Promise<VerifyTokenResponse> {
    const res = await api.get<VerifyTokenResponse>('/verify-reset-token', {
      params: { token, email },
    })
    return res.data
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<ResetPasswordResponse> {
    // Encrypt both passwords using client-side RSA public key before network dispatch
    const encryptedPayload = {
      ...payload,
      newPassword: encryptPassword(payload.newPassword),
      confirmPassword: encryptPassword(payload.confirmPassword),
    }
    const res = await api.post<ResetPasswordResponse>('/reset-password', encryptedPayload)
    return res.data
  },
}
