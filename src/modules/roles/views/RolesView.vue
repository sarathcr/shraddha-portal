<script setup lang="ts">
import { ref } from 'vue'
import {
  AppTabList,
  AppTabPanel,
  AppTabPanels,
  AppTabs,
  AppToast,
  PageLayout,
} from '@/shared/components'

import UsersTab from '../components/UsersTab.vue'
import RolesTab from '../components/RolesTab.vue'

const selectedTab = ref<string>('0')
const tabs = [
  { value: '0', title: 'Users', icon: 'pi pi-users' },
  { value: '1', title: 'Roles', icon: 'pi pi-shield' },
]

const visitedTabs = ref<Set<string>>(new Set(['0']))

const handleTabChange = (newVal: string | number): void => {
  const tabVal = String(newVal)
  selectedTab.value = tabVal
  visitedTabs.value.add(tabVal)
}
</script>

<template>
  <AppToast position="top-right" />
  <PageLayout title="Roles & Access Management">
    <!-- Tabbed Tables Card Container -->
    <div
      class="roles__content w-full overflow-hidden rounded-shr-12 border border-neutral-divider bg-neutral-surface shadow-shr-subtle"
    >
      <AppTabs :value="selectedTab" @update:value="handleTabChange">
        <AppTabList :tabs="tabs" :selected-value="selectedTab" />
        <AppTabPanels class="min-w-0 p-0!">
          <AppTabPanel value="0">
            <UsersTab v-if="visitedTabs.has('0')" v-show="selectedTab === '0'" />
          </AppTabPanel>

          <AppTabPanel value="1">
            <RolesTab v-if="visitedTabs.has('1')" v-show="selectedTab === '1'" />
          </AppTabPanel>
        </AppTabPanels>
      </AppTabs>
    </div>
  </PageLayout>
</template>
<style>
.roles__content .p-tabpanels {
  padding: 0 !important;
}
</style>
