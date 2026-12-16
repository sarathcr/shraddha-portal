<script setup lang="ts">
import { MODULE_IDS } from '@/core/permissions/moduleIds'
import { computed } from 'vue'
import { hasEffectiveModuleAccess } from '@/core/permissions/permissionChecker'
import { PageLayout, PermissionEmptyState } from '@/shared/components'

const financeSections = [
  { label: 'Fund Groups', moduleId: MODULE_IDS.FundGroups, to: '/admin/finance/fund-groups' },
  {
    label: 'Fund Collections',
    moduleId: MODULE_IDS.FundCollection,
    to: '/admin/finance/fund-collection',
  },
]

const accessibleSections = computed(() =>
  financeSections.filter((section) => hasEffectiveModuleAccess(section.moduleId)),
)
</script>

<template>
  <PageLayout title="Finance">
    <section v-if="accessibleSections.length" class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <RouterLink
        v-for="section in accessibleSections"
        :key="section.moduleId"
        :to="section.to"
        class="rounded-shr-12 border border-neutral-divider bg-neutral-surface p-5 text-neutral-text shadow-shr-subtle transition hover:border-brand-primary hover:bg-neutral-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
      >
        <h2 class="font-poppins text-role-card-title font-semibold">{{ section.label }}</h2>
        <p class="mt-2 text-role-body text-neutral-text-muted">Open {{ section.label }}</p>
      </RouterLink>
    </section>
    <PermissionEmptyState v-else />
  </PageLayout>
</template>
