<script setup lang="ts">
import AppButton from './AppButton.vue'

const props = withDefaults(
  defineProps<{
    title?: string
    icon?: string
    actionLabel?: string
    actionIcon?: string
    showAction?: boolean
  }>(),
  {
    title: 'No Data Available',
    icon: 'pi pi-inbox',
    actionLabel: '',
    actionIcon: 'pi pi-plus',
    showAction: false,
  },
)

const emit = defineEmits<{
  (e: 'action'): void
}>()
</script>

<template>
  <div
    class="empty-state w-full bg-neutral-surface rounded-2xl border border-neutral-divider shadow-xs p-8 sm:p-14 text-center flex flex-col items-center justify-center my-6 min-h-[360px] transition-all duration-200 font-poppins"
  >
    <div
      class="size-16 sm:size-20 rounded-2xl bg-brand-primary-light border border-[#c7d0ee] flex items-center justify-center text-brand-primary mb-4 sm:mb-5 shadow-xs"
    >
      <slot name="icon">
        <i :class="[props.icon, 'text-shr-2xl sm:text-shr-3xl']"></i>
      </slot>
    </div>

    <h3
      class="font-poppins text-role-card-title font-semibold text-neutral-text mb-6 tracking-tight"
    >
      <slot name="title">{{ props.title }}</slot>
    </h3>

    <div v-if="props.showAction || $slots.action">
      <slot name="action">
        <AppButton
          v-if="props.actionLabel"
          :label="props.actionLabel"
          :icon="props.actionIcon"
          variant="primary"
          @click="emit('action')"
        />
      </slot>
    </div>
  </div>
</template>
