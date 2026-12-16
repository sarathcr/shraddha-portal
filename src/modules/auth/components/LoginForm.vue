<script lang="ts">
import { AppButton, AppFloatLabel, AppInputText, AppPassword } from '@/shared/components'
import type { LoginCredentials } from '@/modules/auth/types/login.types'
import { defineComponent } from 'vue'
import { useForm, useField } from 'vee-validate'
import { loginSchema } from '@/modules/auth/schemas/loginSchema'
import { useLogin } from '@/modules/auth/composables/useLogin'

export default defineComponent({
  name: 'LoginForm',
  components: {
    AppFloatLabel,
    AppInputText,
    AppPassword,
    AppButton,
  },
  setup() {
    const { handleLogin, isLoading } = useLogin()

    const { handleSubmit, errors } = useForm<LoginCredentials>({
      validationSchema: loginSchema,
    })

    const { value: email } = useField<string>('email')
    const { value: password } = useField<string>('password')

    const onSubmit = handleSubmit(async (values: LoginCredentials) => {
      await handleLogin(values)
    })

    return {
      email,
      password,
      errors,
      onSubmit,
      isLoading,
    }
  },
})
</script>

<template>
  <div class="login-form w-full">
    <h1
      class="font-poppins text-role-page-title tracking-role-page-title font-semibold text-neutral-text"
    >
      Welcome back
    </h1>
    <p class="mt-shr-xs font-poppins text-role-label text-neutral-text-muted">
      Together, We Build More.
    </p>

    <form class="mt-shr-4xl flex flex-col gap-shr-xl" novalidate @submit.prevent="onSubmit">
      <div>
        <AppFloatLabel variant="on">
          <AppInputText
            id="email"
            v-model="email"
            inputmode="email"
            autocomplete="username"
            class="w-full"
            :invalid="!!errors.email"
          />
          <label for="email">Username</label>
        </AppFloatLabel>
        <small
          v-if="errors.email"
          class="mt-shr-xs block font-poppins text-role-caption text-semantic-error"
        >
          {{ errors.email }}
        </small>
      </div>

      <div>
        <AppFloatLabel variant="on">
          <AppPassword
            v-model="password"
            input-id="password"
            autocomplete="current-password"
            toggleMask
            fluid
            :invalid="!!errors.password"
          />
          <label for="password">Password</label>
        </AppFloatLabel>
        <small
          v-if="errors.password"
          class="mt-shr-xs block font-poppins text-role-caption text-semantic-error"
        >
          {{ errors.password }}
        </small>
      </div>

      <router-link
        to="/forgot-password"
        class="-mt-shr-sm self-end font-poppins text-role-label font-medium text-brand-primary hover:text-brand-primary-hover hover:underline"
      >
        Forgot password?
      </router-link>

      <AppButton type="submit" size="large" label="Login" class="w-full" :loading="isLoading" />
    </form>
  </div>
</template>
