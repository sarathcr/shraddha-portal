<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { GATEWAY_BASE_URL } from '@/api/apiConfig'
import AppButton from './AppButton.vue'
import AppDialog from './AppDialog.vue'

/**
 * Previews an uploaded screenshot or receipt in a popup: an image scaled to fit, or a PDF in an
 * embedded viewer, titled with the file name, with "Open in new tab" as a fallback.
 */
const props = defineProps<{
  visible: boolean
  /** The file to preview; `null` while nothing is selected */
  url: string | null
  name: string
}>()

const emit = defineEmits<{ (e: 'update:visible', value: boolean): void }>()

// The API returns root-relative paths (`/api/finance/...`) that only exist on the gateway host
const resolvedUrl = computed(() => {
  const url = props.url
  if (!url || !url.startsWith('/') || url.startsWith('//') || !GATEWAY_BASE_URL) return url
  return `${GATEWAY_BASE_URL}${url}`
})

const isPdf = computed(
  () =>
    /\.pdf$/i.test(props.name) ||
    (resolvedUrl.value ?? '').toLowerCase().startsWith('data:application/pdf'),
)

const failed = ref(false)
// Each file starts with a fresh attempt
watch(
  () => [resolvedUrl.value, props.visible],
  () => {
    failed.value = false
  },
)

const close = (): void => emit('update:visible', false)
</script>

<template>
  <AppDialog
    :visible="visible"
    :header="name || 'Screenshot'"
    modal
    dismissableMask
    :draggable="false"
    :style="{ width: 'min(56rem, calc(100vw - 2rem))' }"
    data-testid="screenshot-preview"
    @update:visible="(open: boolean) => emit('update:visible', open)"
  >
    <div class="flex min-h-48 items-center justify-center font-poppins">
      <p
        v-if="!resolvedUrl || failed"
        class="text-role-body text-neutral-text-muted"
        data-testid="screenshot-unavailable"
      >
        Preview not available
      </p>
      <iframe
        v-else-if="isPdf"
        :src="resolvedUrl"
        :title="name"
        class="h-[70vh] w-full rounded-shr-12 border border-neutral-divider"
        data-testid="screenshot-pdf"
      ></iframe>
      <img
        v-else
        :src="resolvedUrl"
        :alt="name"
        class="max-h-[70vh] max-w-full object-contain"
        data-testid="screenshot-image"
        @error="failed = true"
      />
    </div>
    <template #footer>
      <div class="flex w-full flex-wrap items-center justify-between gap-shr-sm">
        <a
          v-if="resolvedUrl"
          :href="resolvedUrl"
          target="_blank"
          rel="noopener"
          class="inline-flex items-center gap-shr-xs font-poppins text-role-label font-medium text-brand-primary hover:underline"
          data-testid="screenshot-open-tab"
        >
          <i class="pi pi-external-link" aria-hidden="true"></i>Open in new tab
        </a>
        <AppButton label="Close" variant="secondary" class="ml-auto" @click="close" />
      </div>
    </template>
  </AppDialog>
</template>
