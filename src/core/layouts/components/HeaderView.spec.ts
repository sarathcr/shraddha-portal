import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import HeaderView from '@/core/layouts/components/HeaderView.vue'
import { useSidebarStore } from '@/core/sidebar/sidebarStore'
import { useAuthStore } from '@/core/auth/authStore'
import { SIGN_OUT_DURATION_MS } from '@/core/auth/useLogout'
import { usePermissionStore } from '@/core/permissions/permissionStore'
import type { Permission } from '@/core/permissions/permission.types'
import PrimeVue from 'primevue/config'
import { useProfile, resetSharedProfile } from '@/modules/profile/composables/useProfile'

const pushMock = vi.fn()
const popoverToggle = vi.fn()
vi.mock('@/core/router', () => ({
  default: {
    push: (...args: unknown[]) => pushMock(...args),
  },
}))

describe('HeaderView Component', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    resetSharedProfile()
    pushMock.mockClear()
    popoverToggle.mockClear()
  })

  const mountComponent = () => {
    return mount(HeaderView, {
      global: {
        plugins: [PrimeVue],
        directives: { tooltip: {} },
        stubs: {
          AppLogo: true,
          AppPopover: {
            name: 'AppPopover',
            methods: { toggle: popoverToggle },
            template: '<div class="popover-stub"><slot /></div>',
          },
          Menu: {
            name: 'Menu',
            props: ['model'],
            methods: {
              toggle: vi.fn(),
            },
            emits: ['hide'],
            template: '<div class="menu-stub"><slot name="start" /><slot /></div>',
          },
        },
      },
    })
  }

  it('renders correctly', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.get('[data-testid="header-greeting"]').text()).toMatch(
      /^Good (morning|afternoon|evening), there$/,
    )
  })

  it('greets the user by first name', () => {
    useProfile().profile.name = 'Asha Menon'
    const wrapper = mountComponent()
    expect(wrapper.get('[data-testid="header-greeting"]').text()).toMatch(/, Asha$/)
  })

  it('renders user avatar image when avatarUrl is present', () => {
    const { profile } = useProfile()
    profile.avatarUrl = 'https://dev-shraddhaportal-security.runasp.net/uploads/avatars/test.png'
    const wrapper = mountComponent()
    const img = wrapper.find('img')
    expect(img.exists()).toBe(true)
    expect(img.attributes('src')).toBe(
      'https://dev-shraddhaportal-security.runasp.net/uploads/avatars/test.png',
    )
  })

  it('toggles mobile sidebar when menu button clicked', async () => {
    const sidebarStore = useSidebarStore()
    const toggleSpy = vi.spyOn(sidebarStore, 'toggleSidebar')

    const wrapper = mountComponent()
    const toggleBtn = wrapper.find('button[aria-label="Toggle navigation sidebar"]')

    expect(toggleBtn.exists()).toBe(true)
    await toggleBtn.trigger('click')

    expect(toggleSpy).toHaveBeenCalledOnce()
  })

  it('triggers user menu toggle and handles profile / signout commands', async () => {
    const authStore = useAuthStore()
    const clearTokensSpy = vi.spyOn(authStore, 'clearTokens')

    const wrapper = mountComponent()
    const userBtn = wrapper.find('button[aria-controls="user_header_menu"]')
    expect(userBtn.exists()).toBe(true)
    await userBtn.trigger('click')

    // Find the Menu component and verify commands
    const menuComponent = wrapper.findComponent({ name: 'Menu' })
    const model = menuComponent.props('model') as Array<{
      items: Array<{ command: () => Promise<void> }>
    }>
    expect(model).toBeDefined()
    expect(model[0].items).toHaveLength(2)

    // Execute Profile command
    await model[0].items[0].command()
    expect(pushMock).toHaveBeenCalledWith('/profile')

    // Execute Sign Out command: the session is cleared after the sign-out animation
    vi.useFakeTimers()
    const signingOut = model[0].items[1].command()
    expect(clearTokensSpy).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(SIGN_OUT_DURATION_MS)
    await signingOut
    vi.useRealTimers()
    expect(clearTokensSpy).toHaveBeenCalled()
    expect(pushMock).toHaveBeenCalledWith('/login')
  })

  it('formats initials correctly for single-word user names', () => {
    const { profile } = useProfile()
    profile.name = 'Admin'
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('AD')
  })

  it('shows only the primary role when the user has one role', () => {
    useProfile().profile.roles = ['President']
    const wrapper = mountComponent()
    expect(wrapper.findAll('[data-testid="header-role"]').map((b) => b.text())).toEqual([
      'President',
    ])
    expect(wrapper.find('[data-testid="header-more-roles"]').exists()).toBe(false)
  })

  it('shows the first role plus a "+N more" chip that opens every role', async () => {
    useProfile().profile.roles = ['President', 'Treasurer', 'Event Manager']
    const wrapper = mountComponent()

    expect(wrapper.findAll('[data-testid="header-role"]').map((b) => b.text())).toEqual([
      'President',
    ])
    const more = wrapper.get('[data-testid="header-more-roles"]')
    expect(more.text()).toBe('+2 more')
    expect(more.attributes('aria-label')).toBe(
      'Show all 3 roles: President, Treasurer, Event Manager',
    )
    expect(wrapper.findAll('[data-testid="header-popover-role"]').map((b) => b.text())).toEqual([
      'President',
      'Treasurer',
      'Event Manager',
    ])

    await more.trigger('click')
    expect(popoverToggle).toHaveBeenCalledOnce()
  })

  it('summarises roles in the account menu and expands them in place', async () => {
    useProfile().profile.roles = ['President', 'Treasurer', 'Event Manager']
    const wrapper = mountComponent()
    const menuRoles = () => wrapper.findAll('[data-testid="menu-role"]').map((b) => b.text())
    const toggle = () => wrapper.get('[data-testid="menu-more-roles"]')

    expect(wrapper.text()).toContain('Your roles')
    expect(wrapper.text()).not.toContain('Your roles (')
    expect(menuRoles()).toEqual(['President'])
    expect(toggle().text()).toBe('+2 more')
    expect(toggle().attributes('aria-expanded')).toBe('false')

    await toggle().trigger('click')
    expect(menuRoles()).toEqual(['President', 'Treasurer', 'Event Manager'])
    expect(toggle().text()).toBe('Show less')
    expect(toggle().attributes('aria-expanded')).toBe('true')

    // Closing the menu collapses the list again for next time
    wrapper.findComponent({ name: 'Menu' }).vm.$emit('hide')
    await wrapper.vm.$nextTick()
    expect(menuRoles()).toEqual(['President'])
  })

  it('shows no expand control in the account menu for a single role', () => {
    useProfile().profile.roles = ['President']
    const wrapper = mountComponent()
    expect(wrapper.findAll('[data-testid="menu-role"]').map((b) => b.text())).toEqual(['President'])
    expect(wrapper.find('[data-testid="menu-more-roles"]').exists()).toBe(false)
  })

  it('shows a Member badge when the user has no displayable roles', () => {
    const { profile } = useProfile()
    profile.roles = []
    profile.role = ''
    usePermissionStore().setPermissions([])
    const wrapper = mountComponent()
    const badges = wrapper.findAll('[data-testid="header-role"]').map((b) => b.text())
    expect(badges).toEqual(['Member'])
  })

  it('falls back to permissionStore roles when profile roles are empty', () => {
    const { profile } = useProfile()
    profile.roles = []
    const permissionStore = usePermissionStore()
    permissionStore.setPermissions([
      { role: 'AdminHR', module: 'Dashboard', permissions: ['READ' as Permission] },
    ])
    const wrapper = mountComponent()
    const badges = wrapper.findAll('[data-testid="header-role"]').map((b) => b.text())
    expect(badges).toEqual(['AdminHR'])
  })
})
