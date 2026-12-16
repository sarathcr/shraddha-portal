<script setup lang="ts">
import LoginForm from '@/modules/auth/components/LoginForm.vue'
import LoginSlider from '@/modules/auth/components/LoginSlider.vue'
import { AppLogo, AppToast } from '@/shared/components'
import { useLogin } from '@/modules/auth/composables/useLogin'

const { handleLogin } = useLogin()
const currentYear = new Date().getFullYear()
</script>

<template>
  <div
    class="login flex min-h-svh w-full items-center justify-center bg-neutral-background p-shr-lg sm:p-shr-2xl"
  >
    <div
      class="login__card login-enter grid w-full max-w-md grid-cols-1 gap-shr-sm rounded-shr-24 border border-neutral-divider bg-linear-to-b from-neutral-surface via-neutral-surface to-brand-secondary-light p-shr-sm shadow-shr-overlay lg:min-h-176 lg:max-w-6xl lg:grid-cols-2 lg:p-shr-md"
    >
      <div class="login__panel flex flex-col p-shr-xl sm:p-shr-4xl lg:p-shr-6xl">
        <header>
          <AppLogo variant="emblem" size="compact" />
        </header>

        <main class="flex flex-1 items-center justify-center py-shr-6xl">
          <div class="w-full max-w-sm">
            <LoginForm @submit="handleLogin" />
          </div>
        </main>

        <footer
          class="flex flex-wrap items-center justify-between gap-shr-sm font-poppins text-role-caption tracking-role-caption text-neutral-text-muted"
        >
          <span>&copy; {{ currentYear }} Shraddha</span>
        </footer>
      </div>

      <LoginSlider class="hidden lg:flex" />
      <AppToast />
    </div>
  </div>
</template>

<style scoped>
/* Card settles in on arrival (e.g. right after the sign-out overlay fades away) */
.login-enter {
  animation: login-enter calc(var(--duration-shr-slow) * 3) var(--ease-shr-standard) both;
}

@keyframes login-enter {
  from {
    opacity: 0;
    transform: translateY(var(--spacing-shr-2xl)) scale(0.98);
  }
}

@media (prefers-reduced-motion: reduce) {
  .login-enter {
    animation: none;
  }
}
</style>
