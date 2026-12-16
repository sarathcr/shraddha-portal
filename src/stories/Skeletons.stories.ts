import type { Meta, StoryObj } from '@storybook/vue3'
import {
  CardSkeleton,
  ChartSkeleton,
  DetailViewSkeleton,
  PermissionModuleCardSkeleton,
  RoleAccordionSkeleton,
} from '@/shared/components'

const meta: Meta = {
  title: 'Shared/Skeletons',
}

export default meta

export const Chart: StoryObj = {
  render: () => ({
    components: { ChartSkeleton },
    template: '<ChartSkeleton height="280px" />',
  }),
}

export const Card: StoryObj = {
  render: () => ({
    components: { CardSkeleton },
    template: '<CardSkeleton :hasHeader="true" :hasFooter="true" />',
  }),
}

export const RoleAccordion: StoryObj = {
  render: () => ({
    components: { RoleAccordionSkeleton },
    template: '<RoleAccordionSkeleton :count="4" />',
  }),
}

export const DetailView: StoryObj = {
  render: () => ({
    components: { DetailViewSkeleton },
    template: '<DetailViewSkeleton />',
  }),
}

export const PermissionModuleCard: StoryObj = {
  render: () => ({
    components: { PermissionModuleCardSkeleton },
    template: '<PermissionModuleCardSkeleton />',
  }),
}
