<script setup lang="ts">
/* eslint-disable max-lines */
import { onMounted, ref, watch } from 'vue'
import {
  AppAlert,
  AppButton,
  AppCheckbox,
  AppSkeleton,
  AppToast,
  ConfirmDialog,
  NoData,
} from '@/shared/components'
import {
  deleteEventGalleryImages,
  getEventGallery,
  uploadEventGallery,
} from '@/modules/events/services/eventGallery.service'
import EventGalleryPreview from './EventGalleryPreview.vue'
import { validateGalleryImage } from '@/shared/utils/eventImage'
import { useAppToast } from '@/shared/composables/useAppToast'
import type { EventGalleryImage } from '@/modules/events/types/event.types'

const props = withDefaults(
  defineProps<{
    eventId: string
    /** Events UPDATE permission: shows Upload Photos */
    canUpload?: boolean
    /** Events DELETE permission: shows Delete and the image checkboxes */
    canDelete?: boolean
  }>(),
  { canUpload: false, canDelete: false },
)

let toast: ReturnType<typeof useAppToast> | null = null
try {
  toast = useAppToast()
} catch {
  // Toast is optional outside an application-mounted PrimeVue context
}

const showToast = (severity: 'success' | 'error', summary: string, detail: string): void => {
  try {
    toast?.add({ severity, summary, detail, life: 4000 })
  } catch {
    // Toast is optional
  }
}

const loading = ref(false)
const uploading = ref(false)
/** Files in the current upload, each shown as a shimmering tile until the gallery reloads */
const uploadingCount = ref(0)
/** Placeholder tiles while the gallery first loads: two rows of the widest grid */
const LOADING_TILES = 8
const deleting = ref(false)
const error = ref<string | null>(null)
const images = ref<EventGalleryImage[]>([])
const selectedIds = ref<string[]>([])
const failedImageUrls = ref<Set<string>>(new Set())
const deleteVisible = ref(false)
/** Position of the image open in the preview, or null when it is closed */
const previewIndex = ref<number | null>(null)

const loadGallery = async (): Promise<void> => {
  if (!props.eventId) return
  loading.value = true
  error.value = null
  try {
    const response = await getEventGallery(props.eventId)
    if (
      response.succeeded !== false &&
      response.success !== false &&
      (response.succeeded === true ||
        response.success === true ||
        Array.isArray(response.data) ||
        (typeof response.statusCode === 'number' &&
          response.statusCode >= 200 &&
          response.statusCode < 300))
    ) {
      images.value = response.data ?? []
      failedImageUrls.value = new Set()
    } else {
      error.value = response.message || 'Unable to load gallery.'
    }
  } catch {
    error.value = 'Unable to load gallery.'
  } finally {
    loading.value = false
  }
}

const uploadFiles = async (inputEvent: globalThis.Event): Promise<void> => {
  const input = inputEvent.target as HTMLInputElement
  const allFiles = Array.from(input.files ?? [])
  if (!props.canUpload || !allFiles.length) return

  const invalidMessages: string[] = []
  const validFiles = allFiles.filter((file) => {
    const message = validateGalleryImage(file)
    if (message) invalidMessages.push(message)
    return !message
  })

  if (!validFiles.length) {
    error.value = invalidMessages.join(' ')
    input.value = ''
    return
  }

  uploading.value = true
  uploadingCount.value = validFiles.length
  error.value = invalidMessages.length ? invalidMessages.join(' ') : null
  try {
    const response = await uploadEventGallery(props.eventId, validFiles)
    if (response.succeeded || response.success === true) {
      await loadGallery()
      error.value = invalidMessages.length ? invalidMessages.join(' ') : null
      showToast(
        'success',
        'Upload successful',
        `${validFiles.length} image${validFiles.length === 1 ? '' : 's'} uploaded successfully.`,
      )
    } else {
      error.value = [invalidMessages.join(' '), response.message || 'Unable to upload images.']
        .filter(Boolean)
        .join(' ')
    }
  } catch {
    error.value = [invalidMessages.join(' '), 'Unable to upload images.'].filter(Boolean).join(' ')
  } finally {
    uploading.value = false
    uploadingCount.value = 0
    input.value = ''
  }
}

const isSuccessfulResponse = (response: {
  succeeded?: boolean
  success?: boolean
  statusCode?: number
  data?: unknown
}): boolean =>
  response.succeeded === true ||
  response.success === true ||
  (typeof response.statusCode === 'number' &&
    response.statusCode >= 200 &&
    response.statusCode < 300) ||
  (response.succeeded !== false && response.success !== false && response.data !== undefined)

const deleteSelected = async (): Promise<void> => {
  if (!props.canDelete || !selectedIds.value.length) return
  const imageIds = selectedIds.value
    .map((selectedId) => images.value.find((image) => String(image.id) === selectedId)?.id)
    .filter((id): id is string | number => id !== undefined)
  deleting.value = true
  error.value = null
  try {
    const response = await deleteEventGalleryImages(props.eventId, imageIds)
    if (isSuccessfulResponse(response)) {
      deleteVisible.value = false
      selectedIds.value = []
      await loadGallery()
      showToast(
        'success',
        'Gallery updated',
        `${imageIds.length} image${imageIds.length === 1 ? '' : 's'} deleted successfully.`,
      )
    } else {
      error.value = response.message || 'Unable to delete selected images.'
    }
  } catch {
    error.value = 'Unable to delete selected images.'
  } finally {
    deleting.value = false
  }
}

const updateSelection = (value: boolean | string[]): void => {
  selectedIds.value = Array.isArray(value) ? value : []
}

const markImageFailed = (url: string): void => {
  const next = new Set(failedImageUrls.value)
  next.add(url)
  failedImageUrls.value = next
}

onMounted(() => void loadGallery())

watch(
  () => props.eventId,
  () => {
    selectedIds.value = []
    images.value = []
    void loadGallery()
  },
)

watch(images, (currentImages) => {
  const availableIds = new Set(currentImages.map((image) => String(image.id)))
  selectedIds.value = selectedIds.value.filter((id) => availableIds.has(id))
})
</script>

<template>
  <div class="flex flex-col gap-shr-md">
    <AppToast />
    <div
      v-if="props.canUpload || props.canDelete"
      class="flex flex-wrap items-center justify-end gap-2"
    >
      <label
        v-if="props.canUpload"
        for="event-gallery-upload"
        class="inline-flex cursor-pointer items-center gap-2 rounded-md border border-neutral-divider bg-neutral-surface px-3 py-2 font-poppins text-role-label text-neutral-text hover:border-brand-primary hover:text-brand-primary"
        data-testid="upload-gallery-images"
        :class="
          uploading
            ? 'pointer-events-none cursor-not-allowed opacity-60'
            : 'cursor-pointer hover:border-brand-primary hover:text-brand-primary'
        "
      >
        <i class="pi pi-upload" aria-hidden="true" /> Upload Photos
      </label>
      <input
        v-if="props.canUpload"
        id="event-gallery-upload"
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp"
        multiple
        class="hidden"
        :disabled="uploading"
        @change="uploadFiles"
      />
      <AppButton
        v-if="props.canDelete"
        data-testid="delete-selected-gallery"
        label="Delete"
        icon="pi pi-trash"
        variant="danger"
        size="small"
        :disabled="selectedIds.length === 0"
        :loading="deleting"
        @click="deleteVisible = true"
      />
    </div>

    <!-- First load: image-shaped tiles in the same grid as the gallery -->
    <div
      v-if="loading && !uploading"
      class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
      aria-busy="true"
      data-testid="event-gallery-loading"
    >
      <span class="sr-only">Loading images</span>
      <div
        v-for="n in LOADING_TILES"
        :key="n"
        class="aspect-[4/3] overflow-hidden rounded-shr-12"
        aria-hidden="true"
      >
        <AppSkeleton width="100%" height="100%" border-radius="0" />
      </div>
    </div>
    <AppAlert
      v-if="error && !uploading && !loading"
      tone="error"
      title="Gallery action failed"
      :message="error"
      data-testid="event-gallery-error"
    />
    <NoData
      v-if="!loading && !uploading && images.length === 0"
      bordered
      icon="pi pi-images"
      title="No images uploaded yet"
      data-testid="event-gallery-empty"
    />
    <div v-if="!(loading && !uploading) && (images.length > 0 || uploading)">
      <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" data-testid="event-gallery">
        <article
          v-for="(image, imageIndex) in images"
          :key="image.id"
          class="group relative aspect-[4/3] overflow-hidden rounded-shr-12 border border-neutral-divider bg-neutral-surface"
        >
          <button
            type="button"
            class="absolute inset-0 h-full w-full"
            :data-testid="`preview-gallery-${image.id}`"
            :aria-label="`Preview ${image.name}`"
            @click="previewIndex = imageIndex"
          >
            <img
              v-if="image.url && !failedImageUrls.has(image.url)"
              :src="image.url"
              :alt="image.name"
              class="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
              @error="markImageFailed(image.url)"
            />
            <div
              v-else
              class="flex h-full w-full items-center justify-center text-neutral-text-muted"
            >
              <i class="pi pi-image text-3xl" aria-hidden="true" />
            </div>
          </button>
          <!-- Fixed square so the checkbox sits centred, clear of the image corner -->
          <div
            v-if="props.canDelete"
            class="absolute left-2 top-2 z-10 flex size-8 items-center justify-center rounded-md bg-neutral-surface/95 leading-none shadow-sm"
            @click.stop
          >
            <AppCheckbox
              :input-id="`gallery-select-${image.id}`"
              :model-value="selectedIds"
              :value="String(image.id)"
              :binary="false"
              @update:model-value="updateSelection"
            />
          </div>
        </article>
        <!-- One shimmering tile per file being uploaded, after the existing images -->
        <div
          v-for="n in uploading ? uploadingCount : 0"
          :key="`uploading-${n}`"
          class="relative aspect-[4/3] overflow-hidden rounded-shr-12"
          aria-hidden="true"
          data-testid="event-gallery-upload-tile"
        >
          <AppSkeleton width="100%" height="100%" border-radius="0" />
          <i
            class="pi pi-spin pi-spinner absolute inset-0 m-auto size-fit text-neutral-text-muted"
          ></i>
        </div>
      </div>
      <p v-if="uploading" class="sr-only" role="status" data-testid="event-gallery-upload-loading">
        Uploading {{ uploadingCount }} image{{ uploadingCount === 1 ? '' : 's' }}
      </p>
    </div>

    <ConfirmDialog
      v-model:visible="deleteVisible"
      title="Delete Selected Images"
      :message="`Delete ${selectedIds.length} selected image${selectedIds.length === 1 ? '' : 's'}?`"
      confirm-label="Delete"
      cancel-label="Cancel"
      :loading="deleting"
      @confirm="deleteSelected"
    />

    <EventGalleryPreview
      v-model:index="previewIndex"
      :images="images"
      :failed-urls="failedImageUrls"
      @image-error="markImageFailed"
    />
  </div>
</template>
