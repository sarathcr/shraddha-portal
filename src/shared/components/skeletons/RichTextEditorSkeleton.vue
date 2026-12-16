<script setup lang="ts">
import AppSkeleton from '../AppSkeleton.vue'

withDefaults(
  defineProps<{
    /**
     * Whether to show the label skeleton above the editor
     * @default true
     */
    hasLabel?: boolean
    /**
     * Width of the label skeleton placeholder
     * @default '120px'
     */
    labelWidth?: string
    /**
     * Minimum height of the editor content area skeleton
     * @default '240px'
     */
    height?: string
    /**
     * Whether to render the toolbar skeleton placeholder
     * @default true
     */
    hasToolbar?: boolean
  }>(),
  {
    hasLabel: true,
    labelWidth: '120px',
    height: '240px',
    hasToolbar: true,
  },
)
</script>

<template>
  <div
    class="rich-text-editor-skeleton w-full flex flex-col font-poppins"
    aria-busy="true"
    aria-live="polite"
  >
    <!-- Label placeholder -->
    <AppSkeleton
      v-if="hasLabel"
      :width="labelWidth"
      height="1.125rem"
      borderRadius="4px"
      class="mb-2 !rounded-shr-4"
    />

    <!-- Editor box container skeleton matching RichTextEditor structure -->
    <div class="border border-neutral-border rounded-shr-4 bg-neutral-surface overflow-hidden">
      <!-- Toolbar placeholder -->
      <div
        v-if="hasToolbar"
        class="bg-neutral-background border-b border-neutral-divider p-2 flex items-center justify-between gap-2"
      >
        <div class="flex items-center gap-2 flex-wrap">
          <!-- Dropdown format placeholder -->
          <AppSkeleton width="5.5rem" height="1.75rem" borderRadius="4px" class="!rounded-shr-4" />
          <div class="h-4 w-px bg-neutral-divider mx-0.5" />

          <!-- Formatting buttons group placeholder -->
          <div class="flex items-center gap-1">
            <AppSkeleton
              width="1.75rem"
              height="1.75rem"
              borderRadius="4px"
              class="!rounded-shr-4"
            />
            <AppSkeleton
              width="1.75rem"
              height="1.75rem"
              borderRadius="4px"
              class="!rounded-shr-4"
            />
            <AppSkeleton
              width="1.75rem"
              height="1.75rem"
              borderRadius="4px"
              class="!rounded-shr-4"
            />
            <AppSkeleton
              width="1.75rem"
              height="1.75rem"
              borderRadius="4px"
              class="!rounded-shr-4"
            />
          </div>
          <div class="h-4 w-px bg-neutral-divider mx-0.5" />

          <!-- Lists & Link buttons group placeholder -->
          <div class="flex items-center gap-1">
            <AppSkeleton
              width="1.75rem"
              height="1.75rem"
              borderRadius="4px"
              class="!rounded-shr-4"
            />
            <AppSkeleton
              width="1.75rem"
              height="1.75rem"
              borderRadius="4px"
              class="!rounded-shr-4"
            />
            <AppSkeleton
              width="1.75rem"
              height="1.75rem"
              borderRadius="4px"
              class="!rounded-shr-4"
            />
          </div>
        </div>

        <!-- Clean formatting button placeholder -->
        <AppSkeleton width="1.75rem" height="1.75rem" borderRadius="4px" class="!rounded-shr-4" />
      </div>

      <!-- Content body text lines placeholder -->
      <div class="p-4 flex flex-col gap-3" :style="{ minHeight: height }">
        <AppSkeleton width="45%" height="1.25rem" borderRadius="4px" class="!rounded-shr-4" />
        <AppSkeleton width="92%" height="0.875rem" borderRadius="4px" class="!rounded-shr-4" />
        <AppSkeleton width="98%" height="0.875rem" borderRadius="4px" class="!rounded-shr-4" />
        <AppSkeleton width="85%" height="0.875rem" borderRadius="4px" class="!rounded-shr-4" />
        <AppSkeleton width="65%" height="0.875rem" borderRadius="4px" class="!rounded-shr-4" />
      </div>
    </div>
  </div>
</template>
