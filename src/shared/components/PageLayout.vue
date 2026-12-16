<script setup lang="ts">
import { useRouter } from 'vue-router'

const props = defineProps<{
  title: string
  /** One line under the title saying what the page is for */
  subtitle?: string
  /** Shows an icon-only back button before the title; this is its accessible name and tooltip */
  backLabel?: string
  /** Route the back control opens. Without it the control only emits `back`. */
  backTo?: string
}>()

const emit = defineEmits<{
  (e: 'back'): void
}>()

// Undefined outside a router (Storybook), where the control only emits `back`
const router = useRouter() as ReturnType<typeof useRouter> | undefined

const goBack = async (): Promise<void> => {
  emit('back')
  if (props.backTo) await router?.push(props.backTo)
}
</script>

<template>
  <div class="flex w-full flex-col gap-shr-2xl">
    <div class="flex flex-col gap-shr-lg">
      <div class="flex flex-wrap items-center gap-shr-lg" data-testid="page-layout-header">
        <template v-if="backLabel">
          <!-- Icon only: the label is its accessible name and tooltip -->
          <button
            type="button"
            class="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-shr-12 bg-brand-primary-light text-brand-primary shadow-shr-subtle transition-colors hover:bg-brand-secondary-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            :aria-label="backLabel"
            :title="backLabel"
            data-testid="page-layout-back"
            @click="goBack"
          >
            <i class="pi pi-arrow-left" aria-hidden="true"></i>
          </button>
          <span
            class="hidden h-12 w-px shrink-0 bg-neutral-divider sm:block"
            aria-hidden="true"
            data-testid="page-layout-divider"
          ></span>
        </template>

        <div class="flex min-w-48 flex-1 flex-col gap-shr-xs">
          <h1
            class="break-words font-poppins text-role-section-heading font-semibold tracking-role-section-heading text-neutral-text sm:text-role-page-title sm:tracking-role-page-title"
          >
            {{ title }}
          </h1>
          <p
            v-if="subtitle"
            class="font-poppins text-role-body text-neutral-text-muted"
            data-testid="page-layout-subtitle"
          >
            {{ subtitle }}
          </p>
        </div>

        <div
          v-if="$slots.actions"
          class="flex max-w-full shrink-0 flex-wrap items-center gap-shr-sm"
          data-testid="page-layout-actions"
        >
          <slot name="actions" />
        </div>
      </div>
    </div>
    <slot />
  </div>
</template>
