<script setup lang="ts">
import { computed } from 'vue'
import { SectionCard } from '@/shared/components'
import { formatCalendarDate } from '@/shared/utils/dateUtils'
import type { UserProfile } from '../composables/useProfile'

const props = defineProps<{
  profile: UserProfile
}>()

/** Entries without a value are left out */
const fields = computed(() =>
  [
    { label: 'Full Name', icon: 'pi pi-user', value: props.profile.name },
    { label: 'Email Address', icon: 'pi pi-envelope', value: props.profile.email },
    { label: 'Designation / Role', icon: 'pi pi-briefcase', value: props.profile.role },
    { label: 'Phone Number', icon: 'pi pi-phone', value: props.profile.phone },
    {
      label: 'Date of Birth',
      icon: 'pi pi-calendar',
      value: formatCalendarDate(props.profile.dob),
    },
    {
      label: 'Joining Date',
      icon: 'pi pi-calendar',
      value: formatCalendarDate(props.profile.joinedDate),
    },
  ].filter((field) => field.value),
)
</script>

<template>
  <SectionCard title="Personal Information" icon="pi pi-id-card">
    <dl class="grid grid-cols-1 gap-shr-md sm:grid-cols-2">
      <div
        v-for="field in fields"
        :key="field.label"
        class="flex min-w-0 items-start gap-shr-md rounded-shr-8 bg-neutral-background p-shr-md"
      >
        <span
          class="flex size-9 shrink-0 items-center justify-center rounded-shr-8 bg-brand-primary-light text-brand-primary"
          aria-hidden="true"
        >
          <i :class="field.icon"></i>
        </span>
        <div class="flex min-w-0 flex-col gap-shr-xs">
          <dt class="text-role-label font-medium text-neutral-text-muted">{{ field.label }}</dt>
          <dd class="text-role-body wrap-anywhere text-neutral-text">{{ field.value }}</dd>
        </div>
      </div>
    </dl>
  </SectionCard>
</template>
