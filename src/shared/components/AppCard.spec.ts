import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import AppCard from './AppCard.vue'
import type { EntityKind } from '@/shared/types/appCard.types'

type CardProps = InstanceType<typeof AppCard>['$props']

const mountCard = (props: Partial<CardProps> = {}, slots: Record<string, string> = {}) =>
  mount(AppCard, {
    props: { title: 'Annual Sports Day', ...props } as CardProps,
    slots,
    global: { plugins: [PrimeVue] },
    attachTo: document.body,
  })

const byId = (id: string) => `[data-testid="app-card-${id}"]`

describe('AppCard.vue', () => {
  it('renders a full configuration in header, description, meta and footer order', () => {
    const wrapper = mountCard(
      {
        subtitle: 'Sports Committee',
        description: 'Venue, kits and refreshments.',
        avatar: { kind: 'request' },
        status: { label: 'Pending', tone: 'warning' },
        meta: [
          { key: 'owner', icon: 'pi pi-user', value: 'Nisha Rao' },
          { key: 'approver', label: 'Current Approver', value: 'Arun Menon', emphasis: true },
        ],
      },
      {
        actions: '<button data-testid="menu">⋮</button>',
        footer: '<button data-testid="review">Review</button>',
        default: '<p data-testid="extra">Extra</p>',
      },
    )

    expect(wrapper.element.tagName).toBe('ARTICLE')
    expect(wrapper.get(byId('title')).text()).toBe('Annual Sports Day')
    expect(wrapper.get(byId('subtitle')).text()).toBe('Sports Committee')
    const status = wrapper.get(byId('status'))
    expect(status.text()).toBe('Pending')
    expect(status.attributes('data-tone')).toBe('warning')
    expect(wrapper.get(byId('description')).text()).toBe('Venue, kits and refreshments.')
    expect(wrapper.find('[data-testid="menu"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="extra"]').exists()).toBe(true)

    const meta = wrapper.get(byId('meta'))
    expect(meta.classes()).toContain('border-t')
    expect(meta.findAll('li')).toHaveLength(2)
    expect(wrapper.get(byId('meta-owner')).find('i').classes()).toContain('pi-user')
    const approver = wrapper.get(byId('meta-approver'))
    expect(approver.text()).toContain('Current Approver:')
    expect(approver.find('.text-brand-primary').text()).toBe('Arun Menon')
    expect(wrapper.get(byId('footer')).text()).toBe('Review')

    const html = wrapper.html()
    const order = ['app-card-title', 'app-card-description', 'app-card-meta', 'review']
    const positions = order.map((id) => html.indexOf(`data-testid="${id}"`))
    expect(positions).toEqual([...positions].sort((a, b) => a - b))
    wrapper.unmount()
  })

  it('renders only the generic avatar and the title when given just a title', () => {
    const wrapper = mountCard()
    expect(wrapper.get(byId('avatar-icon')).classes()).toEqual(['pi', 'pi-box'])
    expect(wrapper.get(byId('title')).text()).toBe('Annual Sports Day')
    for (const part of ['subtitle', 'status', 'description', 'meta', 'footer']) {
      expect(wrapper.find(byId(part)).exists()).toBe(false)
    }
    expect(wrapper.find('button').exists()).toBe(false)
    wrapper.unmount()
  })

  it.each<[EntityKind, string]>([
    ['user', 'pi-user'],
    ['role', 'pi-shield'],
    ['request', 'pi-file-edit'],
    ['approval', 'pi-check-square'],
    ['committee', 'pi-users'],
    ['event', 'pi-calendar'],
    ['module', 'pi-th-large'],
    ['fund-group', 'pi-users'],
    ['contribution', 'pi-wallet'],
    ['generic', 'pi-box'],
  ])('shows the %s icon', (kind, icon) => {
    const wrapper = mountCard({ avatar: { kind } })
    const avatar = wrapper.get(byId('avatar'))
    expect(avatar.attributes('aria-hidden')).toBe('true')
    expect(avatar.classes()).toEqual(expect.arrayContaining(['size-10', 'rounded-full']))
    expect(avatar.classes()).toContain('bg-brand-primary-light')
    expect(wrapper.get(byId('avatar-icon')).classes()).toContain(icon)
    wrapper.unmount()
  })

  it('shows initials or a custom icon instead of the kind icon, in the given tone', () => {
    const initials = mountCard({ avatar: { kind: 'user', initials: 'NR', tone: 'success' } })
    const avatar = initials.get(byId('avatar'))
    expect(avatar.text()).toBe('NR')
    expect(avatar.classes()).toEqual(expect.arrayContaining(['text-role-label', 'bg-green-50']))
    expect(initials.find(byId('avatar-icon')).exists()).toBe(false)

    const custom = mountCard({ avatar: { kind: 'user', icon: 'pi pi-star' } })
    expect(custom.get(byId('avatar-icon')).classes()).toEqual(['pi', 'pi-star'])
  })

  it('lets the avatar slot replace the avatar content', () => {
    const wrapper = mountCard({}, { avatar: '<img data-testid="photo" alt="" />' })
    expect(wrapper.find('[data-testid="photo"]').exists()).toBe(true)
    expect(wrapper.find(byId('avatar-icon')).exists()).toBe(false)
  })

  it('hides the avatar when avatar is false', () => {
    const wrapper = mountCard({ avatar: false })
    expect(wrapper.find(byId('avatar')).exists()).toBe(false)
  })

  it('shows the empty description text in the muted colour, or nothing when it is unset', () => {
    const withFallback = mountCard({ description: '  ', emptyDescription: 'No description.' })
    const description = withFallback.get(byId('description'))
    expect(description.text()).toBe('No description.')
    expect(description.classes()).toContain('text-neutral-text-muted')

    expect(mountCard({ description: '' }).find(byId('description')).exists()).toBe(false)
  })

  it('clamps long content and keeps the full title in the title attribute', () => {
    const title = 'T'.repeat(200)
    const wrapper = mountCard({
      title,
      subtitle: 'S'.repeat(80),
      description: 'D'.repeat(600),
      meta: [{ key: 'email', value: `${'x'.repeat(50)}@example.org` }],
    })
    const titleEl = wrapper.get(byId('title'))
    expect(titleEl.classes()).toContain('line-clamp-2')
    expect(titleEl.attributes('title')).toBe(title)
    expect(wrapper.get(byId('subtitle')).classes()).toContain('truncate')
    expect(wrapper.get(byId('description')).classes()).toContain('line-clamp-2')
    expect(wrapper.get(byId('meta-email')).find('.truncate').exists()).toBe(true)
  })

  it('uses a custom test id prefix for its inner parts', () => {
    const wrapper = mountCard({
      testIdPrefix: 'request-card',
      status: { label: 'A', tone: 'brand' },
    })
    expect(wrapper.find('[data-testid="request-card-title"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="request-card-status"]').exists()).toBe(true)
  })

  describe('slot-based content (header media, title, subtitle, content)', () => {
    it('renders full-width media first and slots in place of the text props', () => {
      const wrapper = mount(AppCard, {
        props: { avatar: false },
        slots: {
          header: '<img data-testid="cover" alt="" />',
          title: '<span>Onam 2026</span>',
          subtitle: 'Main Auditorium',
          content: '<p data-testid="body">Pookalam and sadhya</p>',
          footer: '<p>Sep 5, 2026</p>',
        },
        global: { plugins: [PrimeVue] },
      })
      const media = wrapper.get(byId('media'))
      expect(media.find('[data-testid="cover"]').exists()).toBe(true)
      expect(media.classes()).toEqual(expect.arrayContaining(['-mx-shr-md', '-mt-shr-md']))
      expect(wrapper.html().indexOf('app-card-media')).toBeLessThan(
        wrapper.html().indexOf('app-card-title'),
      )
      const title = wrapper.get(byId('title'))
      expect(title.element.tagName).toBe('DIV')
      expect(title.text()).toBe('Onam 2026')
      expect(wrapper.get(byId('subtitle')).text()).toBe('Main Auditorium')
      expect(wrapper.get(byId('content')).find('[data-testid="body"]').exists()).toBe(true)
      expect(wrapper.get(byId('footer')).text()).toBe('Sep 5, 2026')
      expect(wrapper.find(byId('avatar')).exists()).toBe(false)
    })

    it('omits the header row when there is nothing to show in it', () => {
      const wrapper = mount(AppCard, {
        props: { avatar: false },
        slots: { content: 'Only content' },
        global: { plugins: [PrimeVue] },
      })
      expect(wrapper.find('header').exists()).toBe(false)
      expect(wrapper.text()).toBe('Only content')
    })

    it('names a clickable card without a title prop "Open" unless ariaLabel is set', () => {
      const wrapper = mount(AppCard, {
        props: { clickable: true },
        slots: { title: 'Slot title' },
        global: { plugins: [PrimeVue] },
      })
      expect(wrapper.get('button').attributes('aria-label')).toBe('Open')
    })
  })

  describe('interaction', () => {
    it('emits one click for a mouse click on the card button', async () => {
      const wrapper = mountCard({ clickable: true })
      const button = wrapper.get('button')
      expect(button.attributes('type')).toBe('button')
      expect(button.attributes('aria-label')).toBe('Open Annual Sports Day')
      expect(wrapper.findAll('button')).toHaveLength(1)
      await button.trigger('click')
      expect(wrapper.emitted('click')).toHaveLength(1)
      expect(wrapper.emitted('click')![0]![0]).toBeInstanceOf(MouseEvent)
      expect(wrapper.classes()).toEqual(expect.arrayContaining(['cursor-pointer', 'group']))
      wrapper.unmount()
    })

    it.each(['Enter', ' '])('emits one click for the %j key', async (key) => {
      const wrapper = mountCard({ clickable: true, ariaLabel: 'Open request 101' })
      const button = wrapper.get('button')
      expect(button.attributes('aria-label')).toBe('Open request 101')
      await button.trigger('keydown', { key })
      expect(wrapper.emitted('click')).toHaveLength(1)
      expect(wrapper.emitted('click')![0]![0]).toBeInstanceOf(KeyboardEvent)

      await button.trigger('keydown', { key, repeat: true })
      expect(wrapper.emitted('click')).toHaveLength(1)
      wrapper.unmount()
    })

    it('does not emit click from the actions slot or the footer', async () => {
      const wrapper = mountCard(
        { clickable: true },
        {
          actions: '<button data-testid="menu">⋮</button>',
          footer: '<button data-testid="review">Review</button>',
        },
      )
      await wrapper.get('[data-testid="menu"]').trigger('click')
      await wrapper.get('[data-testid="review"]').trigger('click')
      expect(wrapper.emitted('click')).toBeUndefined()
      expect(wrapper.get(byId('footer')).classes()).toEqual(
        expect.arrayContaining(['relative', 'z-10']),
      )
      wrapper.unmount()
    })

    it('a static card has no button, no hover styles and never emits click', async () => {
      const wrapper = mountCard()
      expect(wrapper.find('button').exists()).toBe(false)
      expect(wrapper.find('[tabindex]').exists()).toBe(false)
      expect(wrapper.classes()).not.toContain('cursor-pointer')
      await wrapper.trigger('click')
      expect(wrapper.emitted('click')).toBeUndefined()
    })
  })

  describe('loading', () => {
    it('renders the skeleton in place of the card and never emits click', async () => {
      const wrapper = mountCard(
        { clickable: true, loading: true, avatar: false, meta: [{ key: 'a', value: 'b' }] },
        { footer: '<button>Review</button>' },
      )
      const skeleton = wrapper.get('[data-testid="app-card-skeleton"]')
      expect(skeleton.attributes('aria-busy')).toBe('true')
      expect(wrapper.find('article').exists()).toBe(false)
      expect(wrapper.find('[data-testid="app-card-skeleton-avatar"]').exists()).toBe(false)
      expect(wrapper.findAll('[data-testid="app-card-skeleton-meta"]')).toHaveLength(1)
      expect(wrapper.find('[data-testid="app-card-skeleton-footer"]').exists()).toBe(true)
      await skeleton.trigger('click')
      expect(wrapper.emitted('click')).toBeUndefined()
    })
  })
})
