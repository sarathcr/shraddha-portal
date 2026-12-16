<script setup lang="ts">
import { computed } from 'vue'

type TokenSection = 'colors' | 'spacing' | 'radii' | 'borders' | 'shadows' | 'supporting'

const props = defineProps<{ section: TokenSection }>()

const sectionInfo: Record<TokenSection, { title: string; description: string }> = {
  colors: { title: 'Colors', description: 'Brand, neutral, and semantic colors.' },
  spacing: { title: 'Spacing', description: 'A 4px step scale from 0px to 40px.' },
  radii: { title: 'Radius', description: 'The approved corner-radius scale.' },
  borders: { title: 'Borders', description: 'Border widths and styles.' },
  shadows: { title: 'Shadows', description: 'Elevation levels used across the portal.' },
  supporting: { title: 'Supporting tokens', description: 'Motion, opacity, and stacking order.' },
}

const heading = computed(() => sectionInfo[props.section])

const colorGroups = [
  {
    name: 'Brand',
    colors: [
      { name: 'Primary', token: '--color-brand-primary', value: '#4457A5' },
      { name: 'Primary hover', token: '--color-brand-primary-hover', value: '#38498C' },
      { name: 'Primary active', token: '--color-brand-primary-active', value: '#2F3E78' },
      { name: 'Primary light', token: '--color-brand-primary-light', value: '#E9ECF7' },
      { name: 'Secondary', token: '--color-brand-secondary', value: '#74C7F0' },
      { name: 'Secondary hover', token: '--color-brand-secondary-hover', value: '#57B7E8' },
      { name: 'Secondary active', token: '--color-brand-secondary-active', value: '#3EA6D7' },
      { name: 'Secondary light', token: '--color-brand-secondary-light', value: '#E7F6FD' },
    ],
  },
  {
    name: 'Neutral',
    colors: [
      { name: 'Text', token: '--color-neutral-text', value: '#1F2937' },
      { name: 'Secondary text', token: '--color-neutral-text-secondary', value: '#4B5563' },
      { name: 'Muted text', token: '--color-neutral-text-muted', value: '#6B7280' },
      { name: 'Background', token: '--color-neutral-background', value: '#F9FAFB' },
      { name: 'Surface', token: '--color-neutral-surface', value: '#FFFFFF' },
      { name: 'Border', token: '--color-neutral-border', value: '#D1D5DB' },
      { name: 'Divider', token: '--color-neutral-divider', value: '#E5E7EB' },
      { name: 'On fill', token: '--color-neutral-on-fill', value: '#FFFFFF' },
    ],
  },
  {
    name: 'Semantic',
    colors: [
      { name: 'Success', token: '--color-semantic-success', value: '#15803D' },
      { name: 'Warning', token: '--color-semantic-warning', value: '#B45309' },
      { name: 'Error', token: '--color-semantic-error', value: '#B91C1C' },
      { name: 'Success fill', token: '--color-semantic-success-light', value: '#F0FDF4' },
      { name: 'Warning fill', token: '--color-semantic-warning-light', value: '#FFFBEB' },
      { name: 'Error fill', token: '--color-semantic-error-light', value: '#FEF2F2' },
      { name: 'Information', token: '--color-semantic-info', value: '#0369A1' },
    ],
  },
]

const spacing = [
  ['none', '0px'],
  ['xs', '4px'],
  ['sm', '8px'],
  ['md', '12px'],
  ['lg', '16px'],
  ['xl', '20px'],
  ['2xl', '24px'],
  ['3xl', '28px'],
  ['4xl', '32px'],
  ['5xl', '36px'],
  ['6xl', '40px'],
].map(([name, value]) => ({ token: `--spacing-shr-${name}`, value }))

const radii = [
  ['Compact', '--radius-shr-4', '4px'],
  ['Control', '--radius-shr-8', '8px'],
  ['Card', '--radius-shr-12', '12px'],
  ['Large surface', '--radius-shr-24', '24px'],
  ['Pill', '--radius-shr-pill', '9999px'],
].map(([name, token, value]) => ({ name, token, value }))

const borders = [
  { token: '--border-shr-width-0', value: '0px', property: 'borderWidth' },
  { token: '--border-shr-width-1', value: '1px', property: 'borderWidth' },
  { token: '--border-shr-width-2', value: '2px', property: 'borderWidth' },
  { token: '--border-shr-style-solid', value: 'solid', property: 'borderStyle' },
  { token: '--border-shr-style-dashed', value: 'dashed', property: 'borderStyle' },
]

const shadows = [
  ['Subtle', '--shadow-shr-subtle', '0 1px 2px rgba(15, 23, 42, 0.08)'],
  [
    'Raised',
    '--shadow-shr-raised',
    '0 4px 8px -2px rgba(15, 23, 42, 0.12), 0 2px 4px -2px rgba(15, 23, 42, 0.08)',
  ],
  [
    'Overlay',
    '--shadow-shr-overlay',
    '0 12px 24px -6px rgba(15, 23, 42, 0.16), 0 4px 8px -4px rgba(15, 23, 42, 0.08)',
  ],
].map(([name, token, value]) => ({ name, token, value }))

const supporting = [
  ['Fast transition', '--duration-shr-fast', '120ms'],
  ['Standard transition', '--duration-shr-standard', '180ms'],
  ['Slow transition', '--duration-shr-slow', '240ms'],
  ['Ambient loop', '--duration-shr-ambient', '6000ms'],
  ['Standard easing', '--ease-shr-standard', 'cubic-bezier(0.2, 0.8, 0.2, 1)'],
  ['In-out easing', '--ease-shr-in-out', 'ease-in-out'],
  ['Opacity 8', '--opacity-shr-8', '0.08'],
  ['Opacity 80', '--opacity-shr-80', '0.8'],
  ['Base', '--z-index-shr-base', '0'],
  ['Dropdown', '--z-index-shr-dropdown', '1000'],
  ['Sticky', '--z-index-shr-sticky', '1100'],
  ['Overlay', '--z-index-shr-overlay', '1200'],
  ['Modal', '--z-index-shr-modal', '1300'],
  ['Toast', '--z-index-shr-toast', '1400'],
  ['Tooltip', '--z-index-shr-tooltip', '1500'],
].map(([name, token, value]) => ({ name, token, value }))
</script>

<template>
  <main class="mx-auto grid max-w-6xl gap-6 font-poppins text-neutral-text">
    <header>
      <h1 class="text-role-page-title font-semibold tracking-tight">{{ heading.title }}</h1>
      <p class="mt-2 text-role-body text-neutral-text-secondary">{{ heading.description }}</p>
    </header>

    <section v-if="section === 'colors'" class="grid gap-6">
      <div v-for="group in colorGroups" :key="group.name" class="grid gap-3">
        <h2 class="text-role-card-title font-semibold">{{ group.name }}</h2>
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <article
            v-for="color in group.colors"
            :key="color.token"
            class="flex min-w-0 items-center gap-3 rounded-shr-12 border border-neutral-divider bg-neutral-surface p-3"
          >
            <span
              class="size-12 shrink-0 rounded-shr-4 border border-neutral-divider"
              :style="{ backgroundColor: color.value }"
              :aria-label="color.value"
            ></span>
            <span class="min-w-0">
              <strong class="block text-role-label font-semibold">{{ color.name }}</strong>
              <code class="block break-all text-role-caption text-neutral-text-secondary">{{
                color.token
              }}</code>
              <code class="text-role-caption text-neutral-text-muted">{{ color.value }}</code>
            </span>
          </article>
        </div>
      </div>
    </section>

    <section
      v-else-if="section === 'spacing'"
      class="grid gap-2 rounded-shr-12 border border-neutral-divider bg-neutral-surface p-4"
    >
      <div
        v-for="space in spacing"
        :key="space.token"
        class="grid grid-cols-[7rem_minmax(0,1fr)_4rem] items-center gap-3 text-role-caption"
      >
        <code class="break-all text-brand-primary">{{ space.token }}</code>
        <div
          class="h-4 rounded-shr-4 bg-brand-primary"
          :style="{ width: space.value, minWidth: space.value === '0px' ? '1px' : undefined }"
        ></div>
        <span class="text-right text-neutral-text-secondary">{{ space.value }}</span>
      </div>
    </section>

    <section v-else-if="section === 'radii'" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <article
        v-for="item in radii"
        :key="item.token"
        class="grid gap-3 rounded-shr-12 border border-neutral-divider bg-neutral-surface p-4"
      >
        <div class="grid h-20 place-items-center bg-neutral-background">
          <div
            :class="item.token === '--radius-shr-pill' ? 'h-8 w-20' : 'size-14'"
            class="border-2 border-brand-primary bg-brand-primary-light"
            :style="{ borderRadius: item.value }"
          ></div>
        </div>
        <div>
          <strong class="block text-role-label">{{ item.name }}</strong>
          <code class="block text-role-caption text-neutral-text-secondary"
            >{{ item.token }} · {{ item.value }}</code
          >
        </div>
      </article>
    </section>

    <section v-else-if="section === 'borders'" class="grid gap-3 sm:grid-cols-2">
      <article
        v-for="item in borders"
        :key="item.token"
        class="flex items-center justify-between gap-3 rounded-shr-12 border border-neutral-divider bg-neutral-surface p-4"
      >
        <code class="break-all text-role-caption text-brand-primary">{{ item.token }}</code>
        <span
          class="w-20 shrink-0"
          :style="
            item.property === 'borderWidth'
              ? { borderTop: item.value + ' solid #4457a5' }
              : { borderTop: '2px ' + item.value + ' #4457a5' }
          "
        ></span>
        <code class="text-role-caption text-neutral-text-secondary">{{ item.value }}</code>
      </article>
    </section>

    <section v-else-if="section === 'shadows'" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <article
        v-for="item in shadows"
        :key="item.token"
        class="grid gap-3 rounded-shr-12 border border-neutral-divider bg-neutral-surface p-4"
      >
        <div class="grid h-20 place-items-center rounded-shr-4 bg-neutral-background">
          <div
            class="size-14 rounded-shr-12 bg-neutral-surface"
            :style="{ boxShadow: item.value }"
          ></div>
        </div>
        <div>
          <strong class="block text-role-label">{{ item.name }}</strong>
          <code class="block break-all text-role-caption text-neutral-text-secondary">{{
            item.token
          }}</code>
        </div>
      </article>
    </section>

    <section v-else class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <article
        v-for="item in supporting"
        :key="item.token"
        class="min-w-0 rounded-shr-12 border border-neutral-divider bg-neutral-surface p-4"
      >
        <strong class="block text-role-label">{{ item.name }}</strong>
        <code class="mt-1 block break-all text-role-caption text-brand-primary">{{
          item.token
        }}</code>
        <code class="mt-1 block break-all text-role-caption text-neutral-text-secondary">{{
          item.value
        }}</code>
      </article>
    </section>
  </main>
</template>
