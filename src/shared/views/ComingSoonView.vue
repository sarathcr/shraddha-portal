<script setup lang="ts">
import { PageLayout } from '@/shared/components'

/** Placeholder for a page that is planned but not built yet. */
defineProps<{ title: string }>()
</script>

<template>
  <PageLayout :title="title">
    <div
      class="flex min-h-[50vh] w-full flex-col items-center justify-center gap-shr-sm px-shr-lg py-shr-6xl text-center font-poppins"
      data-testid="coming-soon"
    >
      <svg
        viewBox="0 0 96 96"
        class="mb-shr-sm size-24 text-brand-primary"
        fill="none"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        data-testid="coming-soon-rocket"
      >
        <g transform="rotate(45 48 48)">
          <path d="M35 42 23 56v14l12-8M61 42l12 14v14l-12-8" class="fill-neutral-surface" />
          <path d="M48 8c11 11 15 25 14 50H34C33 33 37 19 48 8Z" class="fill-neutral-surface" />
          <path d="M39.5 21h17l2 6h-21z" class="fill-brand-secondary" />
          <circle cx="48" cy="40" r="6" class="fill-brand-secondary" />
          <path d="M40 58v6h16v-6M48 71v15M40 71v9M56 71v9" />
        </g>
      </svg>
      <h2 class="text-role-card-title font-semibold text-neutral-text">Ready for Takeoff</h2>
      <p class="text-role-label text-neutral-text-muted">
        This feature is fueling up and will launch soon. Stay tuned!
      </p>
    </div>
  </PageLayout>
</template>
