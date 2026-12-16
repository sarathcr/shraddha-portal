<script setup lang="ts">
import { computed, useSlots } from 'vue'
import AppBadge, { type BadgeTone } from './AppBadge.vue'
import AppCardSkeleton from './skeletons/AppCardSkeleton.vue'
import type {
  AppCardAvatar,
  AppCardMeta,
  AppCardStatus,
  EntityKind,
} from '@/shared/types/appCard.types'

/**
 * The shared card: one record in a card layout (requests, approvals, users, events, ...).
 * Purely presentational: it emits `click` and never navigates or loads data itself.
 * Text props can be replaced by the `title`, `subtitle` and `content` slots, and `header`
 * renders full-width media (e.g. an image) above everything else.
 */
const props = withDefaults(
  defineProps<{
    title?: string
    subtitle?: string
    /** Plain text; HTML is not rendered */
    description?: string
    /** Shown in the muted colour when `description` is empty; omitted when not set */
    emptyDescription?: string
    /** `false` hides the avatar */
    avatar?: AppCardAvatar | false
    status?: AppCardStatus
    meta?: AppCardMeta[]
    clickable?: boolean
    /** Accessible name of the card button when `clickable`; default `Open <title>` */
    ariaLabel?: string
    /** Renders the skeleton in place of the card */
    loading?: boolean
    /** Prefix of the inner `data-testid`s (`<prefix>-title`, `<prefix>-status`, ...) */
    testIdPrefix?: string
  }>(),
  {
    title: '',
    subtitle: '',
    description: '',
    emptyDescription: '',
    avatar: () => ({ kind: 'generic' }),
    status: undefined,
    meta: () => [],
    clickable: false,
    ariaLabel: '',
    loading: false,
    testIdPrefix: 'app-card',
  },
)

const emit = defineEmits<{
  (e: 'click', event: MouseEvent | KeyboardEvent): void
}>()

defineSlots<{
  /** Header controls such as `RecordActionMenu`; never activates the card */
  actions?: () => unknown
  /** Page-specific content between the description and the meta row */
  default?: () => unknown
  /** Footer controls such as a `Review` button; never activates the card */
  footer?: () => unknown
  /** Replaces the avatar circle content */
  avatar?: () => unknown
  /** Full-width media above the card body, e.g. an image */
  header?: () => unknown
  /** Replaces the `title` text */
  title?: () => unknown
  /** Replaces the `subtitle` text */
  subtitle?: () => unknown
  /** Same as the default slot */
  content?: () => unknown
}>()

const slots = useSlots()

const KIND_ICONS: Record<EntityKind, string> = {
  user: 'pi pi-user',
  role: 'pi pi-shield',
  request: 'pi pi-file-edit',
  approval: 'pi pi-check-square',
  committee: 'pi pi-users',
  event: 'pi pi-calendar',
  module: 'pi pi-th-large',
  'fund-group': 'pi pi-users',
  contribution: 'pi pi-wallet',
  generic: 'pi pi-box',
}

// Same colour pairs as AppBadge, so avatars and badges read as one palette
const AVATAR_TONES: Record<BadgeTone, string> = {
  success: 'bg-green-50 text-green-700',
  neutral: 'bg-neutral-background text-neutral-text-muted',
  brand: 'bg-brand-primary-light text-brand-primary',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-red-50 text-red-700',
  inverse: 'bg-brand-primary text-neutral-on-fill',
}

const avatarConfig = computed(() => (props.avatar === false ? null : props.avatar))
const avatarIcon = computed(
  () => avatarConfig.value?.icon || KIND_ICONS[avatarConfig.value?.kind ?? 'generic'],
)
const avatarToneClass = computed(() => AVATAR_TONES[avatarConfig.value?.tone ?? 'brand'])

const descriptionText = computed(() => props.description.trim())
const showDescription = computed(() => Boolean(descriptionText.value || props.emptyDescription))
const showBottom = computed(() => props.meta.length > 0 || Boolean(slots.footer))
const buttonLabel = computed(
  () => props.ariaLabel || (props.title ? `Open ${props.title}` : 'Open'),
)
const hasTitle = computed(() => Boolean(props.title || slots.title))
const hasSubtitle = computed(() => Boolean(props.subtitle || slots.subtitle))
const showHeader = computed(
  () =>
    Boolean(avatarConfig.value || hasTitle.value || hasSubtitle.value || props.status) ||
    Boolean(slots.actions),
)

const tid = (part: string): string => `${props.testIdPrefix}-${part}`

const activate = (event: MouseEvent | KeyboardEvent): void => {
  if (!props.clickable || props.loading) return
  emit('click', event)
}

// Enter/Space are handled on keydown and their native click suppressed, so each press emits once
const onKeydown = (event: KeyboardEvent): void => {
  event.preventDefault()
  if (!event.repeat) activate(event)
}
</script>

<template>
  <AppCardSkeleton
    v-if="loading"
    :has-avatar="avatar !== false"
    :meta-count="meta.length"
    :has-footer="Boolean($slots.footer)"
  />
  <article
    v-else
    class="relative flex h-full min-w-0 flex-col gap-shr-md rounded-shr-12 border border-neutral-border bg-neutral-surface p-shr-md font-poppins shadow-shr-subtle"
    :class="
      clickable
        ? 'group cursor-pointer transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-brand-primary/50 hover:shadow-shr-raised focus-within:border-brand-primary/50 focus-within:shadow-shr-raised'
        : ''
    "
    :data-clickable="clickable || undefined"
  >
    <div
      v-if="$slots.header"
      class="-mx-shr-md -mt-shr-md overflow-hidden rounded-t-shr-12"
      :data-testid="tid('media')"
    >
      <slot name="header" />
    </div>

    <header v-if="showHeader" class="flex min-w-0 items-start gap-shr-md">
      <span
        v-if="avatarConfig"
        class="flex size-10 shrink-0 items-center justify-center rounded-full text-role-label font-semibold"
        :class="avatarToneClass"
        aria-hidden="true"
        :data-testid="tid('avatar')"
      >
        <slot name="avatar">
          <template v-if="avatarConfig.initials">{{ avatarConfig.initials }}</template>
          <i v-else :class="avatarIcon" :data-testid="tid('avatar-icon')" />
        </slot>
      </span>

      <div class="flex min-w-0 flex-1 flex-col gap-shr-xs">
        <component
          :is="$slots.title ? 'div' : 'h3'"
          v-if="hasTitle"
          class="line-clamp-2 break-words text-role-body font-semibold text-neutral-text"
          :class="clickable ? 'transition-colors group-hover:text-brand-primary' : ''"
          :title="title || undefined"
          :data-testid="tid('title')"
        >
          <button
            v-if="clickable"
            type="button"
            class="line-clamp-2 text-left font-semibold outline-none after:absolute after:inset-0 after:rounded-shr-12 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-brand-primary"
            :aria-label="buttonLabel"
            :data-testid="tid('button')"
            @click="activate"
            @keydown.enter="onKeydown"
            @keydown.space="onKeydown"
          >
            <slot name="title">{{ title }}</slot>
          </button>
          <slot v-else name="title">{{ title }}</slot>
        </component>
        <div
          v-if="hasSubtitle"
          class="truncate text-role-caption text-neutral-text-muted"
          :title="subtitle || undefined"
          :data-testid="tid('subtitle')"
        >
          <slot name="subtitle">{{ subtitle }}</slot>
        </div>
      </div>

      <div
        v-if="status || $slots.actions"
        class="relative z-10 flex max-w-1/2 shrink-0 items-start gap-shr-xs"
      >
        <AppBadge
          v-if="status"
          :value="status.label"
          :tone="status.tone"
          size="sm"
          class="mt-0.5"
          :data-testid="tid('status')"
        />
        <slot name="actions" />
      </div>
    </header>

    <p
      v-if="showDescription"
      class="line-clamp-2 break-words text-role-label font-normal"
      :class="descriptionText ? 'text-neutral-text-secondary' : 'text-neutral-text-muted'"
      :title="descriptionText || undefined"
      :data-testid="tid('description')"
    >
      {{ descriptionText || emptyDescription }}
    </p>

    <div v-if="$slots.default || $slots.content" class="min-w-0" :data-testid="tid('content')">
      <slot />
      <slot name="content" />
    </div>

    <div v-if="showBottom" class="mt-auto flex flex-col gap-shr-md">
      <ul
        v-if="meta.length"
        class="flex flex-wrap gap-x-shr-lg gap-y-shr-sm border-t border-neutral-divider pt-shr-md text-role-caption text-neutral-text-muted"
        :data-testid="tid('meta')"
      >
        <li
          v-for="item in meta"
          :key="item.key"
          class="flex min-w-0 max-w-full items-center gap-1.5"
          :class="item.breakBefore ? 'basis-full' : ''"
          :data-testid="tid(`meta-${item.key}`)"
        >
          <i v-if="item.icon" :class="item.icon" class="text-role-caption" aria-hidden="true" />
          <span v-if="item.label" class="shrink-0 font-medium text-neutral-text-secondary">
            {{ item.label }}:
          </span>
          <span
            class="min-w-0 truncate"
            :class="item.emphasis ? 'font-semibold text-brand-primary' : ''"
            :title="item.value"
          >
            {{ item.value }}
          </span>
        </li>
      </ul>

      <div
        v-if="$slots.footer"
        class="relative z-10 flex items-center justify-end gap-shr-sm"
        :data-testid="tid('footer')"
      >
        <slot name="footer" />
      </div>
    </div>
  </article>
</template>
