<script setup lang="ts">
import TabList from 'primevue/tablist'
import Tab from 'primevue/tab'

interface TabItem {
  value: string
  title: string
  icon?: string
  testId?: string
}

defineProps<{
  tabs: TabItem[]
  selectedValue: string
  /** Greys out every tab but the selected one, e.g. when the list has no records to filter */
  disabled?: boolean
}>()
</script>

<template>
  <TabList
    class="sticky top-0 !p-0 bg-neutral-surface"
    :pt="{
      tabList: { class: '!border-neutral-divider !gap-2' },
      activeBar: { class: '!bg-brand-primary' },
      prevButton: { class: '!shadow-none' },
      nextButton: { class: '!shadow-none' },
    }"
  >
    <Tab
      v-for="tab in tabs"
      :key="tab.value"
      :value="tab.value"
      :disabled="disabled && selectedValue !== tab.value"
      :data-testid="tab.testId"
      :class="[
        'flex items-center gap-1.5 !px-3 !py-2.5 font-semibold transition-colors duration-150 sm:gap-2 sm:!px-4 sm:!py-3 [&.p-tab]:!text-sm [&.p-tab]:!text-neutral-text [&.p-tab]:!rounded-t-md sm:[&.p-tab]:!text-base [&.p-tab:hover]:!text-brand-primary [&.p-tab:hover]:!bg-slate-50',
        {
          '[&.p-tab-active]:!text-brand-primary [&.p-tab-active]:!border-brand-primary [&.p-tab-active]:!bg-transparent':
            selectedValue === tab.value,
          'pointer-events-none opacity-50': disabled && selectedValue !== tab.value,
        },
      ]"
    >
      <i v-if="tab.icon" :class="tab.icon" class="text-xs sm:text-sm"></i>
      <span>{{ tab.title }}</span>
    </Tab>
  </TabList>
</template>
