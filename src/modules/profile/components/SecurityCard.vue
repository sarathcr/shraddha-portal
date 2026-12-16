<script setup lang="ts">
import { AppButton, SectionCard } from '@/shared/components'

const emit = defineEmits<{
  (e: 'update-password'): void
}>()
</script>

<template>
  <SectionCard title="Security & Credentials" icon="pi pi-shield">
    <div class="flex flex-col gap-shr-md rounded-shr-8 bg-neutral-background p-shr-md">
      <div class="flex min-w-0 items-start gap-shr-md">
        <span
          class="flex size-9 shrink-0 items-center justify-center rounded-shr-8 bg-brand-primary-light text-brand-primary"
          aria-hidden="true"
        >
          <i class="pi pi-lock"></i>
        </span>
        <div class="flex min-w-0 flex-col gap-shr-xs">
          <span class="text-role-label font-medium text-neutral-text">Password</span>
          <span class="text-role-caption text-neutral-text-muted"
            >Manage your account password</span
          >
        </div>
      </div>
      <AppButton
        class="w-full"
        label="Update"
        icon="pi pi-key"
        aria-label="Update password"
        variant="primary"
        outlined
        @click="emit('update-password')"
      />
    </div>
  </SectionCard>
</template>
