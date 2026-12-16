import type { Meta, StoryObj } from '@storybook/vue3'
import { createPinia, setActivePinia } from 'pinia'
import HeaderView from '@/core/layouts/components/HeaderView.vue'
import { useProfile } from '@/modules/profile/composables/useProfile'
import { useAuthStore } from '@/core/auth/authStore'

// Initials-style avatar so the story never calls the profile API
const AVATAR =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#e0e7ff"/><text x="32" y="40" font-size="24" text-anchor="middle" fill="#4338ca" font-family="sans-serif">NR</text></svg>',
  )

const withProfile = (name: string, roles: string[]) => () => {
  const pinia = createPinia()
  setActivePinia(pinia)
  // Sign in a sample user so the header treats the profile below as theirs
  useAuthStore().setTokens(`h.${btoa(JSON.stringify({ sub: 'story-user' }))}.s`, 'r')
  const { profile } = useProfile()
  Object.assign(profile, {
    id: 'story-user',
    name,
    email: 'nisha.rao@shraddha.com',
    avatarUrl: AVATAR,
    roles,
    role: roles.join(', '),
  })
  return {
    components: { HeaderView },
    setup: () => ({ pinia }),
    template: '<div class="bg-neutral-background p-4"><HeaderView /></div>',
  }
}

const meta: Meta<typeof HeaderView> = {
  title: 'Layout/HeaderView',
  component: HeaderView,
  parameters: { layout: 'fullscreen' },
}

export default meta
type Story = StoryObj<typeof HeaderView>

export const SingleRole: Story = { render: withProfile('Nisha Rao', ['Admin HR']) }

export const SeveralRoles: Story = {
  render: withProfile('Nisha Rao', ['President', 'Treasurer', 'Event Manager']),
}

export const LongNameAndRoles: Story = {
  render: withProfile('Venkatanarasimharajuvaripeta Subramanian', [
    'Admin HR',
    'Cultural Committee Secretary',
    'Sports Coordinator',
    'Event Manager',
  ]),
}

export const NoRoles: Story = { render: withProfile('Nisha Rao', []) }
