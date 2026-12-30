import { describe, expect, it, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import EventIdentityImageField from './EventIdentityImageField.vue'

const preview = vi.hoisted(() => ({ read: vi.fn() }))
vi.mock('@/shared/utils/eventImage', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/utils/eventImage')>()),
  readEventImagePreview: preview.read,
}))

const mountField = (props: Record<string, unknown> = {}) =>
  mount(EventIdentityImageField, {
    props: { name: 'Annual Day', preview: 'data:image/png;base64,AAA', removed: false, ...props },
  })

const replace = (wrapper: ReturnType<typeof mountField>) =>
  wrapper.get('[data-testid="event-image-upload-control"]')
const remove = (wrapper: ReturnType<typeof mountField>) =>
  wrapper.get('[data-testid="remove-event-image"]')

const pick = async (wrapper: ReturnType<typeof mountField>) => {
  const input = wrapper.get('#event-identity-image')
  const file = new File(['x'], 'cover.png', { type: 'image/png' })
  Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
  await input.trigger('change')
}

describe('EventIdentityImageField', () => {
  beforeEach(() => preview.read.mockReset())

  it('shows the shared banner artwork when no image is selected', () => {
    const wrapper = mountField({ preview: '' })
    expect(wrapper.find('[data-testid="event-image-banner-default"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="event-image-banner-gradient"]').exists()).toBe(false)
  })

  it('falls back to the shared banner artwork when the preview image fails to load', async () => {
    const wrapper = mountField()
    await wrapper.get('img[alt="Event banner preview"]').trigger('error')
    expect(wrapper.find('[data-testid="event-image-banner-default"]').exists()).toBe(true)
  })

  it('enables Replace and Remove when idle', () => {
    const wrapper = mountField()
    expect(replace(wrapper).attributes('aria-disabled')).toBeUndefined()
    expect(remove(wrapper).attributes('disabled')).toBeUndefined()
    expect(wrapper.get('#event-identity-image').attributes('disabled')).toBeUndefined()
  })

  it('disables Replace and Remove while the form saves and uploads the image', async () => {
    const wrapper = mountField({ disabled: true })
    expect(replace(wrapper).attributes('aria-disabled')).toBe('true')
    expect(replace(wrapper).find('.pi-spinner').exists()).toBe(true)
    expect(remove(wrapper).attributes('disabled')).toBeDefined()
    expect(wrapper.get('#event-identity-image').attributes('disabled')).toBeDefined()

    await remove(wrapper).trigger('click')
    expect(wrapper.emitted('update:preview')).toBeUndefined()
  })

  it('disables Replace and Remove while a picked image is read in, then re-enables them', async () => {
    let finish!: (url: string) => void
    preview.read.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    const wrapper = mountField()
    await pick(wrapper)
    expect(replace(wrapper).attributes('aria-disabled')).toBe('true')
    expect(remove(wrapper).attributes('disabled')).toBeDefined()

    finish('data:image/png;base64,BBB')
    await flushPromises()
    expect(wrapper.emitted('update:preview')?.at(-1)).toEqual(['data:image/png;base64,BBB'])
    expect(replace(wrapper).attributes('aria-disabled')).toBeUndefined()
    expect(remove(wrapper).attributes('disabled')).toBeUndefined()
  })
})
