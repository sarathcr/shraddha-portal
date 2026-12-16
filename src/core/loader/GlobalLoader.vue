<script setup lang="ts">
import { ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { AppLoader } from '@/shared/components'
import { useLoaderStore, type GlobalLoaderOptions } from '@/core/loader/loaderStore'

// Mounted once in App.vue so it survives route changes (e.g. dashboard -> login on sign-out)
const { globalLoader } = storeToRefs(useLoaderStore())

// Keep the last content while fading out, so the text doesn't flip to defaults mid-transition
const content = ref<GlobalLoaderOptions | null>(globalLoader.value)
watch(globalLoader, (options) => {
  if (options) content.value = options
})
</script>

<template>
  <AppLoader
    :visible="!!globalLoader"
    :title="content?.title"
    :icon="content?.icon"
    :progress-duration="content?.progressDuration"
    :show-progress="content?.showProgress ?? true"
  />
</template>
