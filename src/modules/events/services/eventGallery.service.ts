import { committeeApi } from '@/shared/constants'
import type { ApiResponse } from '@/shared/types'
import type { EventGalleryImage } from '@/modules/events/types/event.types'
import { normalizeImageSource } from '@/shared/utils/imageSource'

const normalizeGalleryImageId = (record: Record<string, unknown>): string | number => {
  const rawId =
    record.imageId ??
    record.ImageId ??
    record.galleryId ??
    record.GalleryId ??
    record.eventGalleryImageId ??
    record.EventGalleryImageId ??
    record.id ??
    record.Id
  if (typeof rawId === 'number' || typeof rawId === 'string') {
    const trimmed = String(rawId).trim()
    if (/^-?\d+$/.test(trimmed)) return Number(trimmed)
    return trimmed
  }
  return ''
}

const galleryRawUrl = (record: Record<string, unknown>): unknown =>
  record.url ??
  record.Url ??
  record.imageUrl ??
  record.ImageUrl ??
  record.path ??
  record.Path ??
  record.fileUrl ??
  record.FileUrl ??
  record.downloadUrl ??
  record.DownloadUrl ??
  record.location ??
  record.Location ??
  record.imageData ??
  record.ImageData ??
  record.imageBase64 ??
  record.ImageBase64 ??
  record.base64 ??
  record.Base64 ??
  record.image ??
  record.Image ??
  record.src ??
  record.Src ??
  record.filePath ??
  record.FilePath ??
  record.photo ??
  record.Photo ??
  record.picture ??
  record.Picture ??
  record.bytes ??
  record.Bytes ??
  record.data

const nestedGalleryUrl = (rawUrl: unknown, mime: string): string => {
  if (!rawUrl || typeof rawUrl !== 'object') return normalizeImageSource(rawUrl, mime)
  const record = rawUrl as Record<string, unknown>
  return normalizeImageSource(
    record.url ??
      record.Url ??
      record.base64 ??
      record.Base64 ??
      record.imageBase64 ??
      record.data ??
      record.bytes ??
      record.content,
    mime,
  )
}

const normalizeGalleryImage = (payload: unknown): EventGalleryImage | null => {
  if (!payload || typeof payload !== 'object') {
    const url = normalizeImageSource(payload)
    return url ? { id: '', name: 'Event image', url } : null
  }
  const record = payload as Record<string, unknown>
  const id = normalizeGalleryImageId(record)
  const name = String(record.name ?? record.Name ?? record.fileName ?? record.FileName ?? '').trim()
  const rawUrl = galleryRawUrl(record)
  const mime = String(record.contentType ?? record.ContentType ?? 'image/jpeg')
  const url = nestedGalleryUrl(rawUrl, mime)
  if (!id && !name && !url) return null
  return { id, name: name || 'Event image', url }
}

const normalizeGalleryImages = (payload: unknown): EventGalleryImage[] => {
  if (Array.isArray(payload)) {
    return payload
      .map(normalizeGalleryImage)
      .filter((image): image is EventGalleryImage => image !== null)
  }
  if (!payload || typeof payload !== 'object') return []
  const record = payload as Record<string, unknown>
  for (const key of ['data', 'items', 'images', 'gallery', 'result', 'files', 'photos']) {
    const value = record[key]
    if (Array.isArray(value)) {
      return value
        .map(normalizeGalleryImage)
        .filter((image): image is EventGalleryImage => image !== null)
    }
    if (value && typeof value === 'object') {
      const nested = normalizeGalleryImages(value)
      if (nested.length) return nested
    }
  }
  return []
}

export const getEventGallery = async (
  eventId: string,
): Promise<ApiResponse<EventGalleryImage[]>> => {
  const response = await committeeApi.get<ApiResponse<EventGalleryImage[]>>(
    `/Event/${encodeURIComponent(eventId)}/gallery`,
  )
  return {
    ...response.data,
    data: normalizeGalleryImages(response.data),
  }
}

export const uploadEventGallery = async (
  eventId: string,
  files: File[],
): Promise<ApiResponse<EventGalleryImage[]>> => {
  const form = new FormData()
  files.forEach((file) => form.append('files', file, file.name))
  const response = await committeeApi.post<ApiResponse<EventGalleryImage[]>>(
    `/Event/${encodeURIComponent(eventId)}/gallery`,
    form,
  )
  return {
    ...response.data,
    data: normalizeGalleryImages(response.data),
  }
}

export const deleteEventGalleryImages = async (
  eventId: string,
  imageIds: Array<string | number>,
): Promise<ApiResponse<EventGalleryImage[]>> => {
  const integerImageIds = imageIds
    .map((id) => Number(id))
    .filter((id) => Number.isInteger(id) && id >= 0)
  if (!integerImageIds.length) {
    throw new Error('No valid gallery image IDs are available for deletion.')
  }
  const response = await committeeApi.delete<ApiResponse<EventGalleryImage[]>>(
    `/Event/${encodeURIComponent(eventId)}/gallery`,
    { data: { imageIds: integerImageIds } },
  )
  return {
    ...response.data,
    data: normalizeGalleryImages(response.data),
  }
}
