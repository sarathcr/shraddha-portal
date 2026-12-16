<script setup lang="ts">
import type { FundGroupDetailDto } from '../types/fundGroup.types'

/** Description (left out entirely when empty), member count and coordinator */
defineProps<{ group: FundGroupDetailDto }>()
</script>

<template>
  <section
    class="rounded-shr-12 border border-neutral-divider bg-neutral-surface p-shr-lg font-poppins shadow-shr-subtle"
    data-testid="fund-group-summary"
  >
    <p
      v-if="group.description"
      class="text-role-body text-neutral-text-secondary"
      data-testid="fund-group-description"
    >
      {{ group.description }}
    </p>
    <dl
      class="grid gap-shr-md sm:grid-cols-2"
      :class="{ 'mt-shr-md border-t border-neutral-divider pt-shr-md': group.description }"
    >
      <div>
        <dt class="text-role-caption uppercase text-neutral-text-muted">Members</dt>
        <dd class="text-role-card-title font-semibold text-neutral-text">
          {{ group.members.length }}
        </dd>
      </div>
      <div>
        <dt class="text-role-caption uppercase text-neutral-text-muted">Coordinator</dt>
        <dd class="text-role-card-title font-semibold text-neutral-text">
          {{ group.coordinator.name }}
        </dd>
      </div>
    </dl>
  </section>
</template>
