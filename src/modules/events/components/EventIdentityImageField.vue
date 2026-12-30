<script setup lang="ts">
import { computed, ref } from 'vue'
import bannerImage from '@/assets/events/event-detail-banner.jpg'
import {
  EVENT_IMAGE_ACCEPT,
  readEventImagePreview,
  validateEventIdentityImage,
} from '@/shared/utils/eventImage'

const preview = defineModel<string>('preview', { required: true })
const removed = defineModel<boolean>('removed', { required: true })
const emit = defineEmits<{ fileChanged: [file: File | null] }>()

const input = ref<HTMLInputElement | null>(null)
const error = ref<string | null>(null)
const failedPreview = ref('')
const visiblePreview = computed(() =>
  preview.value && preview.value !== failedPreview.value ? preview.value : '',
)

const props = defineProps<{
  name: string
  /** True while the form saves, which is when the image uploads */
  disabled?: boolean
}>()

// Reading a picked file for its preview, before the form can use it
const processing = ref(false)
// Replace and Remove wait until the current image has been read in and saved
const busy = computed((): boolean => !!props.disabled || processing.value)

const handleFile = async (event: globalThis.Event): Promise<void> => {
  const element = event.target as HTMLInputElement
  const file = element.files?.[0]
  if (!file || busy.value) return
  const message = validateEventIdentityImage(file)
  if (message) {
    error.value = message
    emit('fileChanged', null)
    element.value = ''
    return
  }
  error.value = null
  removed.value = false
  failedPreview.value = ''
  emit('fileChanged', file)
  processing.value = true
  try {
    preview.value = await readEventImagePreview(file)
  } finally {
    processing.value = false
  }
}

const remove = (): void => {
  if (busy.value) return
  preview.value = ''
  failedPreview.value = ''
  removed.value = true
  emit('fileChanged', null)
  error.value = null
  if (input.value) input.value.value = ''
}
</script>

<template>
  <div class="md:col-span-2">
    <div class="flex flex-col gap-3">
      <label class="font-poppins text-role-label font-semibold text-neutral-text"
        >Event Image</label
      >
      <div
        data-testid="event-image-banner-control"
        class="relative min-h-52 w-full overflow-hidden rounded-shr-12 border border-neutral-divider"
      >
        <img
          v-if="visiblePreview"
          :src="visiblePreview"
          alt="Event banner preview"
          class="absolute inset-0 h-full w-full object-cover"
          @error="failedPreview = visiblePreview"
        />
        <img
          v-else
          :src="bannerImage"
          alt=""
          data-testid="event-image-banner-default"
          class="absolute inset-0 h-full w-full object-cover object-right"
        />
        <div
          v-if="visiblePreview"
          class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/20"
        />
        <div class="absolute right-4 top-4 z-10 flex items-center gap-2">
          <label
            for="event-identity-image"
            data-testid="event-image-upload-control"
            :aria-label="preview ? 'Replace event image' : 'Upload event image'"
            :title="preview ? 'Replace Image' : 'Upload Image'"
            :aria-disabled="busy || undefined"
            class="inline-flex size-9 items-center justify-center rounded-md border border-white/30 bg-black/45 text-white shadow-sm"
            :class="
              busy
                ? 'pointer-events-none cursor-not-allowed opacity-60'
                : 'cursor-pointer hover:bg-black/60'
            "
          >
            <i
              :class="busy ? 'pi pi-spin pi-spinner' : preview ? 'pi pi-refresh' : 'pi pi-upload'"
              aria-hidden="true"
            />
          </label>
          <input
            id="event-identity-image"
            ref="input"
            type="file"
            :accept="EVENT_IMAGE_ACCEPT"
            class="hidden"
            :disabled="busy"
            @change="handleFile"
          />
          <button
            v-if="preview"
            type="button"
            data-testid="remove-event-image"
            aria-label="Remove event image"
            title="Remove event image"
            :disabled="busy"
            class="inline-flex size-9 items-center justify-center rounded-md border border-white/30 bg-semantic-error text-neutral-on-fill shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
            :class="busy ? '' : 'cursor-pointer hover:bg-semantic-error/90'"
            @click="remove"
          >
            <i class="pi pi-trash" aria-hidden="true" />
          </button>
        </div>
        <div v-if="!visiblePreview" class="absolute inset-x-0 bottom-0 z-10 p-5 text-white sm:p-7">
          <p class="font-poppins text-role-section-heading font-semibold">
            {{ props.name || 'Event name' }}
          </p>
        </div>
      </div>
      <small class="font-poppins text-role-caption text-neutral-text-muted"
        >PNG, JPEG, GIF, or WebP. Maximum 5 MB.</small
      >
      <small v-if="error" data-testid="event-image-error" class="text-semantic-error">{{
        error
      }}</small>
    </div>
  </div>
</template>
