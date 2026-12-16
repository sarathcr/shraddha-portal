<script setup lang="ts">
const props = defineProps<{
  title?: string
  pageName?: string
}>()
</script>

<template>
  <h1
    class="font-poppins text-role-page-title font-semibold text-neutral-text tracking-role-page-title"
  >
    {{ props.title || props.pageName }}
  </h1>
</template>
