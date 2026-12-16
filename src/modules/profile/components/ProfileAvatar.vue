<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{
  name: string
  avatarUrl: string | null
}>()

const emit = defineEmits<{
  (e: 'select', file: File): void
}>()

const inputRef = ref<HTMLInputElement | null>(null)
const imageError = ref(false)

watch(
  () => props.avatarUrl,
  () => {
    imageError.value = false
  },
)

const onChange = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return
  emit('select', file)
  // Reset so re-selecting the same file triggers change again
  target.value = ''
}
</script>

<template>
  <div class="group relative size-24 shrink-0 rounded-shr-pill bg-neutral-surface">
    <img
      v-if="avatarUrl && !imageError"
      :src="avatarUrl"
      alt="Profile picture"
      class="size-full rounded-shr-pill bg-neutral-background object-cover ring-4 ring-neutral-surface"
      @error="imageError = true"
    />
    <div
      v-else
      class="flex size-full select-none items-center justify-center rounded-shr-pill bg-brand-primary text-role-section-heading font-semibold text-neutral-on-fill ring-4 ring-neutral-surface"
      data-testid="profile-initials"
      aria-hidden="true"
    >
      {{ name.slice(0, 2).toUpperCase() }}
    </div>

    <button
      type="button"
      aria-label="Upload profile picture"
      class="absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-shr-xs z-10 rounded-shr-pill bg-neutral-text/60 text-neutral-on-fill opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
      @click="inputRef?.click()"
    >
      <i class="pi pi-camera" aria-hidden="true"></i>
      <span class="text-role-caption font-medium">Upload</span>
    </button>

    <span
      class="pointer-events-none absolute right-0 bottom-0 flex size-8 items-center justify-center rounded-shr-pill border-2 border-neutral-surface bg-brand-primary-light text-brand-primary shadow-shr-subtle"
      aria-hidden="true"
    >
      <i class="pi pi-camera text-shr-sm"></i>
    </span>

    <input
      ref="inputRef"
      type="file"
      accept="image/png, image/jpeg, image/jpg"
      class="hidden"
      @change="onChange"
    />
  </div>
</template>
