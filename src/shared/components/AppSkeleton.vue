<script setup lang="ts">
import Skeleton from 'primevue/skeleton'

defineOptions({ inheritAttrs: false })

defineProps<{
  shape?: 'rectangle' | 'circle'
  size?: string
  width?: string
  height?: string
  borderRadius?: string
  animation?: 'wave' | 'none'
}>()
</script>

<template>
  <Skeleton
    v-bind="$attrs"
    :shape="shape"
    :size="size"
    :width="width"
    :height="height"
    :borderRadius="borderRadius"
    :animation="animation"
  />
</template>
