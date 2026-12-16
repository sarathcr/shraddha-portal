import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import EventGalleryPanel from './EventGalleryPanel.vue'

const gallery = vi.hoisted(() => ({
  get: vi.fn(),
  upload: vi.fn(),
  remove: vi.fn(),
}))

vi.mock('@/modules/events/services/eventGallery.service', () => ({
  getEventGallery: gallery.get,
  uploadEventGallery: gallery.upload,
  deleteEventGalleryImages: gallery.remove,
}))

const IMAGES = [
  { id: 'image-1', name: 'Venue.jpg', url: '/venue.jpg' },
  { id: 'image-2', name: 'Stage.jpg', url: '/stage.jpg' },
]

const mountPanel = (
  eventId = 'evt-1001',
  permissions: { canUpload?: boolean; canDelete?: boolean } = { canUpload: true, canDelete: true },
): VueWrapper =>
  mount(EventGalleryPanel, {
    props: { eventId, ...permissions },
    global: {
      stubs: {
        SectionCard: { template: '<section><slot name="actions" /><slot /></section>' },
        AppButton: {
          props: ['label', 'loading'],
          template: '<button>{{ label }}</button>',
        },
        AppCheckbox: {
          props: ['modelValue', 'value', 'binary'],
          emits: ['update:modelValue'],
          setup(
            props: { modelValue?: unknown; value?: string },
            { emit }: { emit: (e: string, v: string[]) => void },
          ) {
            const toggle = () => {
              const current: string[] = Array.isArray(props.modelValue) ? props.modelValue : []
              const imageId = String(props.value ?? '')
              const next = current.includes(imageId)
                ? current.filter((id) => id !== imageId)
                : [...current, imageId]
              emit('update:modelValue', next)
            }
            return { toggle }
          },
          template: '<input type="checkbox" @change="toggle" />',
        },
        AppDialog: {
          props: ['visible', 'header'],
          template: '<div v-if="visible" role="dialog"><slot /></div>',
        },
        ConfirmDialog: {
          props: ['visible', 'message', 'loading'],
          emits: ['confirm', 'update:visible'],
          template:
            '<div v-if="visible"><span>{{ message }}</span><button data-testid="confirm-btn" @click="$emit(\'confirm\')">Confirm</button></div>',
        },
        DetailViewSkeleton: {
          inheritAttrs: false,
          template: '<div v-bind="$attrs" />',
        },
        AppAlert: {
          props: ['title', 'message'],
          template: '<div role="alert">{{ title }}: {{ message }}</div>',
        },
        NoData: {
          props: ['title', 'description'],
          inheritAttrs: false,
          template: '<div v-bind="$attrs">{{ title }}: {{ description }}<slot /></div>',
        },
      },
    },
  })

const toast = vi.hoisted(() => ({ add: vi.fn() }))

vi.mock('primevue/usetoast', () => ({ useToast: () => toast }))

describe('EventGalleryPanel', () => {
  beforeEach(() => {
    gallery.get.mockReset()
    gallery.upload.mockReset()
    gallery.remove.mockReset()
    toast.add.mockReset()
    gallery.get.mockResolvedValue({ succeeded: true, data: [] })
  })

  // ── Loading & empty states ──────────────────────────────────────────────

  it('renders the skeleton loader while gallery is fetching', async () => {
    gallery.get.mockReturnValue(new Promise(() => undefined)) // never resolves
    const wrapper = mountPanel()
    await new Promise((resolve) => setTimeout(resolve, 0))
    // While loading: image grid and empty-state should not be rendered
    expect(wrapper.find('[data-testid="event-gallery"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="event-gallery-empty"]').exists()).toBe(false)
    // The skeleton element is present (data-testid attribute passed through on `true` stub)
    expect(wrapper.find('[data-testid="event-gallery-loading"]').exists()).toBe(true)
  })

  it('renders the empty Gallery state when no images are returned', async () => {
    gallery.get.mockResolvedValue({ succeeded: true, data: [] })
    const wrapper = mountPanel()
    await flushPromises()
    expect(wrapper.text()).toContain('No images uploaded yet')
    expect(wrapper.find('[data-testid="event-gallery-empty"]').exists()).toBe(true)
  })

  // ── Error state ─────────────────────────────────────────────────────────

  it('renders an error alert when the gallery request fails (error state)', async () => {
    gallery.get.mockResolvedValue({ succeeded: false, message: 'Server unavailable' })
    const wrapper = mountPanel()
    await flushPromises()
    expect(wrapper.find('[data-testid="event-gallery-error"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Gallery action failed')
    expect(wrapper.text()).toContain('Server unavailable')
  })

  it('renders an error alert when the gallery request throws', async () => {
    gallery.get.mockRejectedValue(new Error('Network error'))
    const wrapper = mountPanel()
    await flushPromises()
    expect(wrapper.find('[data-testid="event-gallery-error"]').exists()).toBe(true)
  })

  // ── Success / image grid ────────────────────────────────────────────────

  it('loads and renders uploaded Gallery images in a responsive grid', async () => {
    gallery.get.mockResolvedValue({ succeeded: true, data: IMAGES })
    const wrapper = mountPanel()
    await flushPromises()
    expect(wrapper.find('[data-testid="event-gallery"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="preview-gallery-image-1"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="preview-gallery-image-2"]').exists()).toBe(true)
  })

  // ── Image selection / selected count ────────────────────────────────────

  it('labels the delete button plainly, with no selected-count text', async () => {
    gallery.get.mockResolvedValue({ succeeded: true, data: IMAGES })
    const wrapper = mountPanel()
    await flushPromises()
    expect(wrapper.get('[data-testid="delete-selected-gallery"]').text()).toBe('Delete')
    expect(wrapper.find('[data-testid="gallery-selected-count"]').exists()).toBe(false)
    expect(wrapper.text()).not.toMatch(/selected/i)
  })

  it('enables Delete when an image checkbox is selected', async () => {
    gallery.get.mockResolvedValue({ succeeded: true, data: IMAGES })
    const wrapper = mountPanel()
    await flushPromises()
    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    expect(checkboxes.length).toBeGreaterThanOrEqual(1)
    await checkboxes[0]!.trigger('change')
    await flushPromises()
    expect(
      wrapper.get('[data-testid="delete-selected-gallery"]').attributes('disabled'),
    ).toBeUndefined()
  })

  it('shows Delete disabled until at least one image is selected', async () => {
    gallery.get.mockResolvedValue({ succeeded: true, data: IMAGES })
    const wrapper = mountPanel()
    await flushPromises()
    const findDeleteSelected = () => wrapper.findAll('button').find((b) => b.text() === 'Delete')

    expect(findDeleteSelected()).toBeDefined()
    expect(findDeleteSelected()!.attributes('disabled')).toBeDefined()

    await wrapper.findAll('input[type="checkbox"]')[0]!.trigger('change')
    await flushPromises()
    expect(findDeleteSelected()!.attributes('disabled')).toBeUndefined()
  })

  // ── Upload ──────────────────────────────────────────────────────────────

  it('upload refreshes the gallery on success', async () => {
    gallery.get.mockResolvedValue({ succeeded: true, data: [] })
    gallery.upload.mockResolvedValue({ succeeded: true, data: IMAGES })
    const wrapper = mountPanel()
    await flushPromises()
    const uploadInput = wrapper.find('#event-gallery-upload')
    const file = new File(['data'], 'photo.jpg', { type: 'image/jpeg' })
    Object.defineProperty(uploadInput.element, 'files', { value: [file], configurable: true })
    gallery.get.mockResolvedValueOnce({ succeeded: true, data: IMAGES })
    await uploadInput.trigger('change')
    await flushPromises()
    expect(gallery.upload).toHaveBeenCalledWith('evt-1001', [file])
    // gallery.get called twice: on mount + after upload
    expect(gallery.get).toHaveBeenCalledTimes(2)
  })

  it('shows image-shaped loading tiles, then keeps the gallery and adds one tile per upload', async () => {
    let finishLoad!: (value: unknown) => void
    gallery.get.mockReturnValueOnce(new Promise((resolve) => (finishLoad = resolve)))
    const wrapper = mountPanel()
    await flushPromises()
    const loading = wrapper.get('[data-testid="event-gallery-loading"]')
    expect(loading.findAll('.aspect-\\[4\\/3\\]')).toHaveLength(8)
    finishLoad({ succeeded: true, data: IMAGES })
    await flushPromises()

    let finishUpload!: (value: unknown) => void
    gallery.upload.mockReturnValueOnce(new Promise((resolve) => (finishUpload = resolve)))
    const input = wrapper.find('#event-gallery-upload')
    const files = ['a.jpg', 'b.jpg'].map((n) => new File(['x'], n, { type: 'image/jpeg' }))
    Object.defineProperty(input.element, 'files', { value: files, configurable: true })
    await input.trigger('change')
    await flushPromises()
    // Existing images stay, with a shimmering tile for each file being uploaded
    expect(wrapper.find('[data-testid="event-gallery"]').exists()).toBe(true)
    expect(wrapper.findAll('[data-testid="event-gallery-upload-tile"]')).toHaveLength(2)
    expect(wrapper.get('[data-testid="event-gallery-upload-loading"]').text()).toBe(
      'Uploading 2 images',
    )

    gallery.get.mockResolvedValueOnce({ succeeded: true, data: IMAGES })
    finishUpload({ succeeded: true })
    await flushPromises()
    expect(wrapper.findAll('[data-testid="event-gallery-upload-tile"]')).toHaveLength(0)
  })

  it('shows upload error on failure without clearing the gallery', async () => {
    gallery.get.mockResolvedValue({ succeeded: true, data: IMAGES })
    gallery.upload.mockResolvedValue({ succeeded: false, message: 'Upload failed' })
    const wrapper = mountPanel()
    await flushPromises()
    const uploadInput = wrapper.find('#event-gallery-upload')
    const file = new File(['data'], 'photo.jpg', { type: 'image/jpeg' })
    Object.defineProperty(uploadInput.element, 'files', { value: [file], configurable: true })
    await uploadInput.trigger('change')
    await flushPromises()
    expect(wrapper.find('[data-testid="event-gallery-error"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Upload failed')
  })

  it('rejects oversized gallery files but uploads valid files', async () => {
    const valid = new File(['valid'], 'valid.jpg', { type: 'image/jpeg' })
    const oversizedBlob = new Blob([new Uint8Array(10 * 1024 * 1024 + 1)], { type: 'image/jpeg' })
    const oversized = new File([oversizedBlob], 'oversized.jpg', { type: 'image/jpeg' })

    gallery.get.mockResolvedValue({ succeeded: true, data: IMAGES })
    gallery.upload.mockResolvedValue({ succeeded: true, data: IMAGES })
    const wrapper = mountPanel()
    await flushPromises()

    const input = wrapper.find('#event-gallery-upload')
    Object.defineProperty(input.element, 'files', { value: [valid, oversized], configurable: true })
    await input.trigger('change')
    await flushPromises()

    expect(gallery.upload).toHaveBeenCalledWith('evt-1001', [valid])
    expect(wrapper.text()).toContain('oversized.jpg')
    expect(wrapper.text()).toContain('10 MB')
  })

  // ── Delete selected images ─────────────────────────────────────────────────────

  it('shows a confirmation dialog before deleting selected images', async () => {
    gallery.get.mockResolvedValue({ succeeded: true, data: IMAGES })
    const wrapper = mountPanel()
    await flushPromises()
    // Select an image
    await wrapper.findAll('input[type="checkbox"]')[0]!.trigger('change')
    await flushPromises()
    // Click Delete — service must NOT be called yet
    const deleteBtn = wrapper.findAll('button').find((b) => b.text() === 'Delete')
    await deleteBtn!.trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-testid="confirm-btn"]').exists()).toBe(true)
    expect(gallery.remove).not.toHaveBeenCalled()
  })

  it('deletes confirmed selected images and clears selection', async () => {
    gallery.get.mockResolvedValue({ succeeded: true, data: IMAGES })
    gallery.remove.mockResolvedValue({ succeeded: true, data: [IMAGES[1]] })
    const wrapper = mountPanel()
    await flushPromises()
    // Select first image
    await wrapper.findAll('input[type="checkbox"]')[0]!.trigger('change')
    await flushPromises()
    // Open confirm dialog
    const deleteBtn = wrapper.findAll('button').find((b) => b.text() === 'Delete')
    await deleteBtn!.trigger('click')
    await flushPromises()
    // Confirm
    await wrapper.find('[data-testid="confirm-btn"]').trigger('click')
    await flushPromises()
    expect(gallery.remove).toHaveBeenCalledWith('evt-1001', [IMAGES[0]!.id])
    // Selection is cleared after successful delete
    expect(
      wrapper.get('[data-testid="delete-selected-gallery"]').attributes('disabled'),
    ).toBeDefined()
  })

  it('shows partial-failure error when delete response has succeeded false', async () => {
    gallery.get.mockResolvedValue({ succeeded: true, data: IMAGES })
    gallery.remove.mockResolvedValue({ succeeded: false, message: 'Partial failure' })
    const wrapper = mountPanel()
    await flushPromises()
    await wrapper.findAll('input[type="checkbox"]')[0]!.trigger('change')
    await flushPromises()
    const deleteBtn = wrapper.findAll('button').find((b) => b.text() === 'Delete')
    await deleteBtn!.trigger('click')
    await flushPromises()
    await wrapper.find('[data-testid="confirm-btn"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-testid="event-gallery-error"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Partial failure')
  })

  it('clears selection when delete returns success instead of succeeded', async () => {
    gallery.get.mockResolvedValue({ succeeded: true, data: IMAGES })
    gallery.remove.mockResolvedValue({ success: true, message: 'Deleted', data: [IMAGES[1]] })
    const wrapper = mountPanel()
    await flushPromises()
    await wrapper.findAll('input[type="checkbox"]')[0]!.trigger('change')
    await flushPromises()
    const deleteBtn = wrapper.findAll('button').find((b) => b.text() === 'Delete')
    await deleteBtn!.trigger('click')
    await flushPromises()
    await wrapper.find('[data-testid="confirm-btn"]').trigger('click')
    await flushPromises()
    expect(
      wrapper.get('[data-testid="delete-selected-gallery"]').attributes('disabled'),
    ).toBeDefined()
    expect(wrapper.find('[data-testid="event-gallery-error"]').exists()).toBe(false)
  })

  // ── Preview ─────────────────────────────────────────────────────────────

  it('opens the image preview dialog when clicking an image', async () => {
    gallery.get.mockResolvedValue({ succeeded: true, data: IMAGES })
    const wrapper = mountPanel()
    await flushPromises()
    await wrapper.find('[data-testid="preview-gallery-image-1"]').trigger('click')
    await flushPromises()
    // AppDialog becomes visible with the preview image
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
  })

  it('shows success feedback after an upload is completed', async () => {
    gallery.get.mockResolvedValue({ succeeded: true, data: [] })
    gallery.upload.mockResolvedValue({ succeeded: true, data: IMAGES })
    const wrapper = mountPanel()
    await flushPromises()
    const uploadInput = wrapper.find('#event-gallery-upload')
    const file = new File(['data'], 'photo.jpg', { type: 'image/jpeg' })
    Object.defineProperty(uploadInput.element, 'files', { value: [file], configurable: true })
    gallery.get.mockResolvedValue({ succeeded: true, data: IMAGES })
    await uploadInput.trigger('change')
    await flushPromises()

    expect(toast.add).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'success',
        detail: '1 image uploaded successfully.',
      }),
    )
  })

  // ── Permissions ─────────────────────────────────────────────────────────

  it('hides Upload, Delete and the image checkboxes without UPDATE or DELETE permission', async () => {
    gallery.get.mockResolvedValue({ succeeded: true, data: IMAGES })
    const wrapper = mountPanel('evt-1001', { canUpload: false, canDelete: false })
    await flushPromises()
    expect(wrapper.find('[data-testid="upload-gallery-images"]').exists()).toBe(false)
    expect(wrapper.find('#event-gallery-upload').exists()).toBe(false)
    expect(wrapper.find('[data-testid="delete-selected-gallery"]').exists()).toBe(false)
    expect(wrapper.findAll('input[type="checkbox"]')).toHaveLength(0)
    expect(wrapper.find('[data-testid="event-gallery"]').exists()).toBe(true)
  })

  it('shows only Upload with UPDATE but not DELETE permission', async () => {
    gallery.get.mockResolvedValue({ succeeded: true, data: IMAGES })
    const wrapper = mountPanel('evt-1001', { canUpload: true, canDelete: false })
    await flushPromises()
    expect(wrapper.find('[data-testid="upload-gallery-images"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="delete-selected-gallery"]').exists()).toBe(false)
    expect(wrapper.findAll('input[type="checkbox"]')).toHaveLength(0)
  })

  it('shows only Delete and checkboxes with DELETE but not UPDATE permission', async () => {
    gallery.get.mockResolvedValue({ succeeded: true, data: IMAGES })
    const wrapper = mountPanel('evt-1001', { canUpload: false, canDelete: true })
    await flushPromises()
    expect(wrapper.find('[data-testid="upload-gallery-images"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="delete-selected-gallery"]').exists()).toBe(true)
    expect(wrapper.findAll('input[type="checkbox"]').length).toBeGreaterThan(0)
  })

  it('does not invite uploads in the empty state without UPDATE permission', async () => {
    gallery.get.mockResolvedValue({ succeeded: true, data: [] })
    const wrapper = mountPanel('evt-1001', { canUpload: false, canDelete: false })
    await flushPromises()
    expect(wrapper.text()).not.toContain('Upload images to start')
  })
})
