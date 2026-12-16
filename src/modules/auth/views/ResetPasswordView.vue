<script setup lang="ts">
import { AppAlert, AppButton, AppFloatLabel, AppLogo, AppPassword } from '@/shared/components'
import { useResetPassword } from '../composables/useResetPassword'

const {
  isVerifyingToken,
  isTokenValid,
  tokenError,
  newPassword,
  confirmPassword,
  passwordError,
  isLoading,
  isResetSuccess,
  handleResetPassword,
} = useResetPassword()
</script>

<template>
  <div
    class="reset-password flex min-h-screen w-full items-center justify-center bg-neutral-background p-shr-md sm:p-shr-xl"
  >
    <div
      class="flex w-full max-w-md flex-col items-center rounded-shr-12 border border-neutral-divider bg-neutral-surface p-shr-xl shadow-shr-subtle sm:p-shr-2xl"
    >
      <div class="mb-shr-xl flex w-full justify-center">
        <AppLogo variant="full" size="small" />
      </div>

      <div class="w-full">
        <!-- Token Verification Spinner -->
        <div v-if="isVerifyingToken" class="py-shr-2xl text-center">
          <i class="pi pi-spin pi-spinner mb-shr-sm text-shr-2xl text-brand-primary"></i>
          <p class="font-poppins text-role-label text-neutral-text-muted">
            Verifying password reset link...
          </p>
        </div>

        <div v-else-if="!isTokenValid" class="w-full">
          <h1
            class="mb-shr-lg text-center font-poppins text-role-card-title font-semibold text-neutral-text"
          >
            Reset link unavailable
          </h1>
          <AppAlert
            tone="error"
            title="Invalid or expired link"
            class="mb-shr-lg"
            :message="
              tokenError ||
              'This password reset link is invalid or has expired. Please request a new one.'
            "
          />
          <router-link to="/forgot-password" class="block">
            <AppButton label="Request a new link" class="w-full" />
          </router-link>
        </div>

        <!-- Success State -->
        <div
          v-else-if="isResetSuccess"
          class="p-6 rounded-xl bg-emerald-50 border border-emerald-200 text-center"
        >
          <i class="pi pi-check-circle text-3xl text-emerald-600 mb-2"></i>
          <h3 class="text-base font-bold text-emerald-800 mb-1">Password Reset Complete!</h3>
          <p class="text-xs text-emerald-700 mb-4 leading-relaxed">
            Your password has been successfully updated. You can now sign in with your new
            credentials.
          </p>
          <router-link to="/login">
            <AppButton label="Sign In Now" variant="primary" size="small" />
          </router-link>
        </div>

        <!-- Active Reset Password Form -->
        <div v-else>
          <h1 class="text-center font-poppins text-role-card-title font-semibold text-neutral-text">
            Set new password
          </h1>
          <p
            class="mb-shr-xl mt-shr-xs text-center font-poppins text-role-label text-neutral-text-muted"
          >
            Please enter your new password below.
          </p>

          <form @submit.prevent="handleResetPassword">
            <div class="form-group mb-4">
              <AppFloatLabel variant="on">
                <AppPassword
                  id="newPassword"
                  v-model="newPassword"
                  class="w-full"
                  input-class="w-full"
                  toggle-mask
                  :feedback="true"
                />
                <label for="newPassword">New Password</label>
              </AppFloatLabel>
            </div>

            <div class="form-group mb-4">
              <AppFloatLabel variant="on">
                <AppPassword
                  id="confirmPassword"
                  v-model="confirmPassword"
                  class="w-full"
                  input-class="w-full"
                  toggle-mask
                  :feedback="false"
                />
                <label for="confirmPassword">Confirm New Password</label>
              </AppFloatLabel>
              <small v-if="passwordError" class="text-red-500 mt-1 block text-xs">
                {{ passwordError }}
              </small>
            </div>

            <AppButton
              type="submit"
              class="w-full mb-4"
              label="Reset Password"
              :loading="isLoading"
            />
          </form>

          <div class="mt-shr-xl">
            <router-link to="/login" class="block">
              <AppButton label="Back to Sign In" icon="pi pi-arrow-left" outlined class="w-full" />
            </router-link>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
