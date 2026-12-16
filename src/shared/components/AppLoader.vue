<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    /** Shows the loader; toggling it fades the loader in and out */
    visible?: boolean
    title?: string
    /** PrimeIcons class shown inside the spinning ring */
    icon?: string
    /** When set (ms), the bar fills once over this time; otherwise it loops indefinitely */
    progressDuration?: number
    /** Show the progress bar under the title */
    showProgress?: boolean
    /** Cover the whole viewport (default) or only the nearest positioned parent */
    fullscreen?: boolean
  }>(),
  {
    visible: true,
    title: 'Loading',
    icon: 'pi pi-sync',
    progressDuration: undefined,
    showProgress: true,
    fullscreen: true,
  },
)

const isDeterminate = computed(() => props.progressDuration !== undefined)
const progressStyle = computed(() =>
  isDeterminate.value ? { animationDuration: `${props.progressDuration}ms` } : undefined,
)
</script>

<template>
  <Transition name="app-loader">
    <div
      v-if="visible"
      class="app-loader inset-0 z-shr-overlay flex items-center justify-center bg-neutral-background/70 backdrop-blur-sm"
      :class="fullscreen ? 'fixed' : 'absolute'"
      role="status"
      aria-live="polite"
      :aria-label="title"
      data-testid="app-loader"
    >
      <div class="app-loader__content flex flex-col items-center gap-shr-md">
        <!-- Icon inside a spinning gradient ring -->
        <div class="relative flex size-14 items-center justify-center">
          <svg class="app-loader__ring absolute inset-0" viewBox="0 0 56 56" aria-hidden="true">
            <defs>
              <linearGradient id="app-loader-ring" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="var(--color-brand-secondary)" />
                <stop offset="1" stop-color="var(--color-brand-primary)" />
              </linearGradient>
            </defs>
            <circle
              cx="28"
              cy="28"
              r="25"
              fill="none"
              stroke="var(--color-brand-primary-light)"
              stroke-width="3"
            />
            <circle
              cx="28"
              cy="28"
              r="25"
              fill="none"
              stroke="url(#app-loader-ring)"
              stroke-width="3"
              stroke-linecap="round"
              stroke-dasharray="50 107"
            />
          </svg>
          <i :class="icon" class="text-shr-lg text-brand-primary" aria-hidden="true"></i>
        </div>

        <p
          class="font-poppins text-role-label font-medium text-neutral-text"
          data-testid="app-loader-title"
        >
          {{ title }}
        </p>

        <div
          v-if="showProgress"
          class="relative h-1 w-24 overflow-hidden rounded-shr-pill bg-brand-primary-light"
          aria-hidden="true"
        >
          <div
            class="h-full rounded-shr-pill bg-linear-to-r from-brand-secondary to-brand-primary"
            :class="isDeterminate ? 'app-loader__bar--fill' : 'app-loader__bar--loop'"
            :style="progressStyle"
          ></div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.app-loader-enter-active,
.app-loader-leave-active {
  transition: opacity var(--duration-shr-slow) var(--ease-shr-standard);
}

.app-loader-enter-from,
.app-loader-leave-to {
  opacity: 0;
}

.app-loader__ring {
  animation: app-loader-spin calc(var(--duration-shr-slow) * 3) linear infinite;
}

.app-loader__bar--fill {
  animation: app-loader-fill linear both;
}

.app-loader__bar--loop {
  position: absolute;
  width: 40%;
  animation: app-loader-loop calc(var(--duration-shr-slow) * 4) var(--ease-shr-in-out) infinite;
}

@keyframes app-loader-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes app-loader-fill {
  from {
    width: 0;
  }
  to {
    width: 100%;
  }
}

@keyframes app-loader-loop {
  from {
    left: -40%;
  }
  to {
    left: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .app-loader__ring {
    animation: none;
  }
}
</style>
