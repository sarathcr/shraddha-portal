<script setup lang="ts">
import { formatLongDate } from '@/shared/utils/dateUtils'

const formattedDate = formatLongDate()
</script>

<template>
  <div
    class="relative overflow-hidden rounded-shr-12 border border-brand-secondary/50 bg-gradient-to-r from-brand-secondary-light via-brand-secondary to-brand-secondary-hover p-shr-2xl text-neutral-text shadow-shr-raised sm:p-shr-4xl"
  >
    <!-- Background Ambient Lighting Effect -->
    <div
      class="pointer-events-none absolute -right-16 -top-16 size-72 rounded-shr-pill bg-white/35 blur-3xl"
    ></div>
    <div
      class="pointer-events-none absolute right-1/3 -bottom-16 size-64 rounded-shr-pill bg-white/25 blur-2xl"
    ></div>

    <div
      class="relative z-10 flex flex-col justify-between gap-shr-2xl lg:flex-row lg:items-center"
    >
      <!-- Left: Contextual Greeting & Date -->
      <div class="flex flex-col gap-shr-sm">
        <span class="text-role-caption font-medium text-neutral-text">{{ formattedDate }}</span>

        <h1
          class="mt-shr-xs text-role-section-heading font-semibold tracking-role-section-heading text-neutral-text sm:text-role-hero sm:tracking-role-hero"
        >
          A Better Way to Stay Connected.
        </h1>
        <p class="max-w-xl text-role-body text-neutral-text">
          Discover events, connect with members, track finances, and stay informed.
        </p>
      </div>
    </div>
  </div>
</template>
