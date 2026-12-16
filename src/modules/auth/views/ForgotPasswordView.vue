<script setup lang="ts">
import { AppButton, AppFloatLabel, AppInputText, AppLogo } from '@/shared/components'
import { useForgotPassword } from '../composables/useForgotPassword'

const { email, error, isLoading, isSubmitted, cooldownSeconds, handleForgotPassword } =
  useForgotPassword()
</script>

<template>
  <div
    class="forgot-password flex min-h-screen w-full items-center justify-center bg-neutral-background p-shr-md sm:p-shr-xl"
  >
    <div
      class="flex w-full max-w-md flex-col items-center rounded-shr-12 border border-neutral-divider bg-neutral-surface p-shr-xl shadow-shr-subtle sm:p-shr-2xl"
    >
      <div class="mb-shr-xl flex w-full justify-center">
        <AppLogo variant="full" size="small" />
      </div>

      <div class="w-full">
        <h1 class="text-center font-poppins text-role-card-title font-semibold text-neutral-text">
          Forgot password?
        </h1>
        <p
          class="mb-shr-xl mt-shr-xs text-center font-poppins text-role-label text-neutral-text-muted"
        >
          Enter your registered email address to receive password recovery instructions.
        </p>

        <div
          v-if="isSubmitted"
          class="mb-shr-xl rounded-shr-8 border border-semantic-success/30 bg-semantic-success-light p-shr-md text-role-label text-neutral-text"
          role="status"
        >
          <div class="mb-shr-xs flex items-center gap-shr-sm font-semibold text-semantic-success">
            <i class="pi pi-check-circle" aria-hidden="true"></i>
            <span>Check your email</span>
          </div>
          <p class="text-role-caption text-neutral-text-secondary">
            If an account exists with this email, we have dispatched a password reset link. Please
            check your inbox and follow the instructions.
          </p>
        </div>

        <form v-if="!isSubmitted" @submit.prevent="handleForgotPassword">
          <div class="mb-shr-xl">
            <AppFloatLabel variant="on">
              <AppInputText
                id="email"
                v-model="email"
                class="w-full"
                type="email"
                :class="{ 'p-invalid': !!error }"
              />
              <label for="email">Work Email Address</label>
            </AppFloatLabel>
            <small
              v-if="error"
              class="mt-shr-xs block font-poppins text-role-caption text-semantic-error"
              >{{ error }}</small
            >
          </div>

          <AppButton
            type="submit"
            class="mb-shr-sm w-full"
            :label="cooldownSeconds > 0 ? `Resend link in ${cooldownSeconds}s` : 'Send Reset Link'"
            :loading="isLoading"
            :disabled="cooldownSeconds > 0"
          />
        </form>
        <router-link v-if="!isSubmitted" to="/login" class="block">
          <AppButton label="Back to Sign In" icon="pi pi-arrow-left" outlined class="w-full" />
        </router-link>
      </div>
    </div>
  </div>
</template>
