<script setup lang="ts">
import { RouterView } from 'vue-router'
import GlobalLoader from '@/core/loader/GlobalLoader.vue'
</script>

<template>
  <RouterView />
  <GlobalLoader />
</template>
