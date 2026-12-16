<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'emblem' | 'full'
    alt?: string
    size?: 'default' | 'small' | 'compact'
  }>(),
  {
    variant: 'emblem',
    alt: 'Shraddha Logo',
    size: 'default',
  },
)
</script>

<template>
  <div v-if="variant === 'full'" class="flex w-full justify-center">
    <img
      src="@/assets/logo.png"
      :alt="alt"
      class="object-contain"
      :class="
        size === 'small'
          ? 'h-20 sm:w-52'
          : size === 'compact'
            ? 'h-12 sm:w-40'
            : 'h-[150px] sm:w-64'
      "
      decoding="async"
    />
  </div>
  <div v-else class="flex min-w-0 items-center justify-center gap-3 md:justify-start">
    <span
      class="flex w-auto shrink-0 items-center justify-center"
      :class="size === 'small' ? 'h-20' : size === 'compact' ? 'h-8' : 'h-11 sm:h-12'"
      aria-hidden="true"
    >
      <img
        src="@/assets/logo-emblem.png"
        :alt="alt"
        class="h-full w-auto object-contain"
        decoding="async"
      />
    </span>
    <div class="flex min-w-0 flex-col text-left leading-none">
      <span class="font-poppins text-base font-bold tracking-normal text-brand-primary sm:text-xl">
        SHRADDHA
      </span>
    </div>
  </div>
</template>
