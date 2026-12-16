<script setup lang="ts">
import { ref } from 'vue'
import ActionButton from './ActionButton.vue'
import AppMenu, { type MenuItem } from './AppMenu.vue'

/** Row/card "⋮" actions menu, shared so every row menu looks the same. */
defineProps<{
  items: MenuItem[]
  /** Accessible name for the trigger, e.g. "Actions for Nisha Rao" */
  title: string
}>()

/** An item's optional `title`, e.g. why it is disabled, shown on hover */
const itemPt = ({ context }: { context: { item: MenuItem } }) =>
  context.item.title ? { title: context.item.title } : {}

const menuRef = ref<InstanceType<typeof AppMenu> | null>(null)

const toggle = (event: Event): void => {
  menuRef.value?.toggle(event)
}
</script>

<template>
  <div v-if="items.length" class="relative">
    <ActionButton icon="pi pi-ellipsis-v" :title="title" @click.stop="toggle" />
    <AppMenu
      ref="menuRef"
      :model="items"
      :popup="true"
      class="action-menu !min-w-48 !p-1"
      :pt="{
        item: itemPt,
        itemLink: { class: '!gap-2.5 !px-3 !py-[9px]' },
      }"
    />
  </div>
</template>
