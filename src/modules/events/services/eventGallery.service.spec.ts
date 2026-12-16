import { beforeEach, describe, expect, it, vi } from 'vitest'

const post = vi.hoisted(() => vi.fn())
const get = vi.hoisted(() => vi.fn())
const remove = vi.hoisted(() => vi.fn())

vi.mock('@/shared/constants', () => ({
  committeeApi: { post, get, delete: remove },
}))

import {
  deleteEventGalleryImages,
  getEventGallery,
  uploadEventGallery,
} from './eventGallery.service'

describe('eventGallery service', () => {
  beforeEach(() => {
    post.mockReset()
    get.mockReset()
    remove.mockReset()
  })

  it('normalizes nested gallery response shapes', async () => {
    get.mockResolvedValue({
      data: {
        succeeded: true,
        data: {
          items: [{ id: 'gallery-1', name: 'photo.jpg', imageUrl: '/media/photo.jpg' }],
        },
      },
    })

    const response = await getEventGallery('event-1')

    expect(response.data).toHaveLength(1)
    expect(response.data?.[0]).toMatchObject({ id: 'gallery-1', name: 'photo.jpg' })
    expect(response.data?.[0]?.url).toContain('/media/photo.jpg')
  })

  it('uploads named files as multipart form data', async () => {
    post.mockResolvedValue({
      data: {
        succeeded: true,
        data: [{ id: 'gallery-1', name: 'photo.jpg', url: '/photo.jpg' }],
      },
    })

    const file = new File(['image'], 'photo.jpg', { type: 'image/jpeg' })
    await uploadEventGallery('event-1', [file])

    const [path, form, config] = post.mock.calls[0] as [string, FormData, unknown]
    expect(path).toBe('/Event/event-1/gallery')
    expect(form).toBeInstanceOf(FormData)
    expect(form.getAll('files')).toHaveLength(1)
    expect(form.get('files')).toMatchObject({ name: 'photo.jpg', type: 'image/jpeg' })
    expect(config).toBeUndefined()
  })

  it('deletes gallery images with integer DTO IDs', async () => {
    remove.mockResolvedValue({ data: { succeeded: true } })

    await deleteEventGalleryImages('event-1', [1, '2', 3])

    const [path, config] = remove.mock.calls[0] as [string, { data: { imageIds: number[] } }]
    expect(path).toBe('/Event/event-1/gallery')
    expect(config.data).toEqual({ imageIds: [1, 2, 3] })
  })

  it('does not request missing relative uploads paths as image sources', async () => {
    get.mockResolvedValue({
      data: {
        succeeded: true,
        data: [{ id: 12, name: 'gallery.png', url: '/uploads/events/12/gallery.png' }],
      },
    })

    const response = await getEventGallery('12')

    expect(response.data?.[0]?.url).toBe('')
  })
})
