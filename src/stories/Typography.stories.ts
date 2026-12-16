import type { Meta, StoryObj } from '@storybook/vue3'

const meta = {
  title: 'Design System',
  parameters: {
    layout: 'padded',
  },
  render: () => ({
    template: `
      <main class="mx-auto grid max-w-5xl gap-8 font-poppins text-neutral-text">
        <section aria-labelledby="font-family-heading" class="grid gap-3">
          <div>
            <h2 id="font-family-heading" class="text-role-section-heading font-semibold">Font family and weights</h2>
            <p class="mt-1 text-role-label text-neutral-text-secondary">Poppins · sans-serif</p>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <p class="rounded-shr-12 border border-neutral-divider bg-neutral-surface p-4 text-shr-md font-normal">Regular 400 — The quick brown fox jumps over the lazy dog.</p>
            <p class="rounded-shr-12 border border-neutral-divider bg-neutral-surface p-4 text-shr-md font-medium">Medium 500 — The quick brown fox jumps over the lazy dog.</p>
            <p class="rounded-shr-12 border border-neutral-divider bg-neutral-surface p-4 text-shr-md font-semibold">Semibold 600 — The quick brown fox jumps over the lazy dog.</p>
            <p class="rounded-shr-12 border border-neutral-divider bg-neutral-surface p-4 text-shr-md font-bold">Bold 700 — The quick brown fox jumps over the lazy dog.</p>
          </div>
        </section>

        <section aria-labelledby="type-scale-heading" class="grid gap-3">
          <div>
            <h2 id="type-scale-heading" class="text-role-section-heading font-semibold">Size scale</h2>
            <p class="mt-1 text-role-label text-neutral-text-secondary">Rem based sizes from 12px to 36px.</p>
          </div>
          <div class="overflow-x-auto rounded-shr-12 border border-neutral-divider bg-neutral-surface">
            <div class="grid min-w-[34rem] grid-cols-[5rem_1fr_8rem] items-center gap-4 border-b border-neutral-divider px-4 py-3 text-role-caption font-semibold uppercase text-neutral-text-muted">
              <span>Token</span><span>Preview</span><span>Size</span>
            </div>
            <div v-for="size in sizes" :key="size.name" class="grid min-w-[34rem] grid-cols-[5rem_1fr_8rem] items-center gap-4 border-b border-neutral-divider px-4 py-3 last:border-0">
              <code class="text-role-caption text-brand-primary">{{ size.name }}</code>
              <span :class="['font-poppins leading-tight', size.className]">Shraddha Portal Aa</span>
              <code class="text-role-caption text-neutral-text-secondary">{{ size.rem }} · {{ size.px }}px</code>
            </div>
          </div>
        </section>

        <section aria-labelledby="semantic-roles-heading" class="grid gap-3">
          <div>
            <h2 id="semantic-roles-heading" class="text-role-section-heading font-semibold">Semantic roles</h2>
            <p class="mt-1 text-role-label text-neutral-text-secondary">Use role classes to keep hierarchy consistent across the portal.</p>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <article v-for="role in roles" :key="role.name" class="min-w-0 rounded-shr-12 border border-neutral-divider bg-neutral-surface p-4">
              <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
                <code class="text-role-caption font-medium text-brand-primary">text-role-{{ role.name }}</code>
                <span class="text-role-caption text-neutral-text-muted">{{ role.size }} · {{ role.weight }} · {{ role.line }}</span>
              </div>
              <p :class="['font-poppins text-neutral-text', role.className]">{{ role.sample }}</p>
            </article>
          </div>
        </section>
      </main>
    `,
    setup() {
      const sizes = [
        { name: '--text-shr-xs', rem: '0.75rem', px: 12, className: 'text-shr-xs' },
        { name: '--text-shr-sm', rem: '0.875rem', px: 14, className: 'text-shr-sm' },
        { name: '--text-shr-md', rem: '1rem', px: 16, className: 'text-shr-md' },
        { name: '--text-shr-lg', rem: '1.125rem', px: 18, className: 'text-shr-lg' },
        { name: '--text-shr-xl', rem: '1.25rem', px: 20, className: 'text-shr-xl' },
        { name: '--text-shr-2xl', rem: '1.5rem', px: 24, className: 'text-shr-2xl' },
        { name: '--text-shr-3xl', rem: '1.75rem', px: 28, className: 'text-shr-3xl' },
        { name: '--text-shr-4xl', rem: '2rem', px: 32, className: 'text-shr-4xl' },
        { name: '--text-shr-5xl', rem: '2.25rem', px: 36, className: 'text-shr-5xl' },
      ]
      const roles = [
        {
          name: 'hero',
          size: '2.25rem',
          weight: 600,
          line: '1.15',
          className: 'text-role-hero font-semibold tracking-tight',
          sample: 'Shraddha Enterprise Portal',
        },
        {
          name: 'page-title',
          size: '1.625rem',
          weight: 600,
          line: '1.2',
          className: 'text-role-page-title font-semibold tracking-role-page-title',
          sample: 'Committee Management',
        },
        {
          name: 'section-heading',
          size: '1.5rem',
          weight: 600,
          line: '1.3',
          className: 'text-role-section-heading font-semibold',
          sample: 'Executive Committee Members',
        },
        {
          name: 'card-title',
          size: '1.0625rem',
          weight: 600,
          line: '1.35',
          className: 'text-role-card-title font-semibold',
          sample: 'Total Revenue Overview',
        },
        {
          name: 'body',
          size: '1rem',
          weight: 400,
          line: '1.5',
          className: 'text-role-body',
          sample: 'Manage user accounts, roles, and permissions across all modules.',
        },
        {
          name: 'label',
          size: '0.875rem',
          weight: 500,
          line: '1.4',
          className: 'text-role-label font-medium',
          sample: 'Email Address / Username',
        },
        {
          name: 'caption',
          size: '0.75rem',
          weight: 400,
          line: '1.4',
          className: 'text-role-caption text-neutral-text-muted',
          sample: 'Last modified on October 26, 2026',
        },
      ]
      return { sizes, roles }
    },
  }),
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Typography: Story = {}
