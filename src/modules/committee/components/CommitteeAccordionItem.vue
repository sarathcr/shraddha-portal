<script setup lang="ts">
import { AccordionRow, NoData, RecordActionMenu } from '@/shared/components'
import type { Committee, CommitteeUser } from '../types/committee.types'
import { memberDesignation, memberName } from '../utils/committeeList'
import { formatDate, parseDDMMYYYY } from '@/shared/utils/dateUtils'
import { initials } from '@/shared/utils/nameUtils'

const props = defineProps<{
  committee: Committee
  expanded: boolean
  canUpdate: boolean
  canDelete: boolean
  canView: boolean
  canViewHistory: boolean
}>()

const emit = defineEmits<{
  (e: 'toggle', id: string): void
  (e: 'edit', committee: Committee): void
  (e: 'delete', committee: Committee): void
  (e: 'view', committee: Committee): void
  (e: 'history', committee: Committee): void
}>()

const period = (): string =>
  props.committee.startDate || props.committee.endDate
    ? `${props.committee.startDate ? formatDate(parseDDMMYYYY(props.committee.startDate)) : '—'} – ${props.committee.endDate ? formatDate(parseDDMMYYYY(props.committee.endDate)) : '—'}`
    : 'Period not set'

const groups = (): { title: string; members: CommitteeUser[]; executive: boolean }[] => [
  { title: 'Core Members', members: props.committee.coreMembers ?? [], executive: false },
  {
    title: 'Executive Members',
    members: props.committee.executiveMembers ?? [],
    executive: true,
  },
]
</script>

<template>
  <AccordionRow
    :data-testid="`committee-${committee.id}`"
    :expanded="expanded"
    :panel-id="`committee-details-${committee.id}`"
    :toggle-label="`${expanded ? 'Hide' : 'Show'} details for committee ${committee.year}`"
    :panel-label="`Committee ${committee.year} details`"
    :is-active="committee.isActive"
    panel-class="sm:ml-6"
    @toggle="emit('toggle', committee.id)"
  >
    <template #title>
      <span class="font-poppins text-role-card-title font-semibold text-neutral-text">{{
        committee.year
      }}</span>
      <span
        class="rounded-shr-pill bg-neutral-background px-shr-sm py-shr-xs font-poppins text-role-label font-normal text-neutral-text-secondary"
        >{{ period() }}</span
      >
    </template>

    <template #actions>
      <RecordActionMenu
        :title="`Actions for committee ${committee.year}`"
        :can-view="canView"
        :can-update="canUpdate"
        :can-view-history="canViewHistory"
        :can-delete="canDelete"
        @view="emit('view', committee)"
        @edit="emit('edit', committee)"
        @history="emit('history', committee)"
        @delete="emit('delete', committee)"
      />
    </template>

    <div class="mb-shr-md flex items-start gap-shr-sm">
      <i class="pi pi-calendar mt-1 text-neutral-text-muted" aria-hidden="true"></i>
      <div class="font-poppins">
        <p class="text-role-caption text-neutral-text-muted">Period of action</p>
        <p class="text-role-label font-medium text-neutral-text">{{ period() }}</p>
      </div>
    </div>
    <div class="grid grid-cols-1 gap-shr-md md:grid-cols-2">
      <section
        v-for="group in groups()"
        :key="group.title"
        class="overflow-hidden rounded-lg border border-neutral-divider bg-white hover:bg-white"
      >
        <h3
          class="flex items-center gap-shr-sm border-b border-neutral-divider bg-neutral-background px-3 py-2 font-poppins text-role-label text-neutral-text"
        >
          <i
            class="pi text-brand-primary"
            :class="group.executive ? 'pi-user' : 'pi-users'"
            aria-hidden="true"
          ></i>
          {{ group.title }}
        </h3>
        <ul v-if="group.members.length" class="divide-y divide-neutral-divider">
          <li
            v-for="m in group.members"
            :key="m.userId"
            class="flex items-center gap-shr-sm px-shr-md py-shr-sm font-poppins"
          >
            <span
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-primary-light text-role-caption font-medium text-brand-primary"
              aria-hidden="true"
              >{{ initials(memberName(m)) }}</span
            >
            <div class="min-w-0 flex-1">
              <p class="truncate text-role-label font-medium text-neutral-text">
                {{ memberName(m) }}
              </p>
              <p v-if="memberDesignation(m)" class="text-role-caption text-neutral-text-muted">
                {{ memberDesignation(m) }}
              </p>
            </div>
          </li>
        </ul>
        <NoData v-else size="sm" icon="pi pi-user-plus" title="No members added" />
      </section>
    </div>
  </AccordionRow>
</template>
