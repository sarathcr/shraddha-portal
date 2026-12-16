<script setup lang="ts">
import { ConfirmDialog } from '@/shared/components'
import type { RequestDto } from '@/modules/request-management/types/request.types'

defineProps<{
  /** The request awaiting confirmation; the dialog is open while set */
  request: RequestDto | null
  loading?: boolean
}>()

const emit = defineEmits<{
  (e: 'confirm'): void
  (e: 'cancel'): void
}>()
</script>

<template>
  <ConfirmDialog
    :visible="!!request"
    title="Delete Request"
    :message="`Delete &quot;${request?.title ?? ''}&quot;? This action cannot be undone.`"
    icon-class="text-semantic-error text-shr-3xl"
    :loading="loading"
    @confirm="emit('confirm')"
    @cancel="emit('cancel')"
  />
</template>
