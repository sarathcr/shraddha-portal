<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { AppButton, AppDialog } from '@/shared/components'
import type { EventGalleryImage } from '@/modules/events/types/event.types'

/**
 * Full-size preview of one gallery image, with Previous / Next (buttons and ← → keys) and a
 * "3 of 12" counter. `index` is the open image; null closes the preview.
 */
const props = defineProps<{
  images: EventGalleryImage[]
  /** Image URLs that failed to load, shown as a placeholder instead */
  failedUrls: Set<string>
}>()
const index = defineModel<number | null>('index', { required: true })
const emit = defineEmits<{ (e: 'image-error', url: string): void }>()

const image = computed((): EventGalleryImage | null =>
  index.value === null ? null : (props.images[index.value] ?? null),
)
const hasPrevious = computed((): boolean => index.value !== null && index.value > 0)
const hasNext = computed(
  (): boolean => index.value !== null && index.value < props.images.length - 1,
)

const previous = (): void => {
  if (hasPrevious.value) index.value = index.value! - 1
}
const next = (): void => {
  if (hasNext.value) index.value = index.value! + 1
}

// ← → move between images while the preview is open, wherever focus is in the dialog
const onKeydown = (event: KeyboardEvent): void => {
  if (index.value === null) return
  if (event.key === 'ArrowLeft') previous()
  else if (event.key === 'ArrowRight') next()
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <AppDialog
    :visible="image !== null"
    :header="image?.name ?? 'Image Preview'"
    modal
    :style="{ width: '42rem', maxWidth: '90vw' }"
    @update:visible="index = $event ? index : null"
  >
    <div class="flex flex-col gap-shr-md" data-testid="gallery-preview">
      <img
        v-if="image?.url && !failedUrls.has(image.url)"
        :key="image.url"
        :src="image.url"
        :alt="image.name"
        class="max-h-[70vh] w-full rounded-md object-contain"
        @error="emit('image-error', image.url)"
      />
      <div
        v-else-if="image"
        class="flex min-h-64 items-center justify-center rounded-md bg-neutral-background text-neutral-text-muted"
      >
        <i class="pi pi-image text-5xl" aria-hidden="true" />
      </div>

      <div v-if="images.length > 1" class="flex items-center justify-between gap-shr-sm">
        <AppButton
          label="Previous"
          icon="pi pi-chevron-left"
          variant="secondary"
          size="small"
          :disabled="!hasPrevious"
          data-testid="gallery-preview-previous"
          @click="previous"
        />
        <span
          class="font-poppins text-role-caption text-neutral-text-muted"
          aria-live="polite"
          data-testid="gallery-preview-counter"
        >
          {{ (index ?? 0) + 1 }} of {{ images.length }}
        </span>
        <AppButton
          label="Next"
          icon="pi pi-chevron-right"
          icon-pos="right"
          variant="secondary"
          size="small"
          :disabled="!hasNext"
          data-testid="gallery-preview-next"
          @click="next"
        />
      </div>
    </div>
  </AppDialog>
</template>
