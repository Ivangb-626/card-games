/** Lado de la foto de perfil: se guarda cuadrada y pequeña. */
const PHOTO_SIZE = 256
/** Tamaño máximo del archivo que elige el jugador, antes de recortarlo. */
export const MAX_PHOTO_FILE_BYTES = 15 * 1024 * 1024

export type PhotoError = 'not-image' | 'too-big' | 'unreadable'

/** Recorta la imagen al centro, la reduce a 256×256 y la convierte en WebP (o JPEG si el navegador no sabe). */
export async function prepareProfilePhoto(file: File): Promise<{ ok: true; photo: Blob } | { ok: false; error: PhotoError }> {
  if (!file.type.startsWith('image/')) return { ok: false, error: 'not-image' }
  if (file.size > MAX_PHOTO_FILE_BYTES) return { ok: false, error: 'too-big' }
  try {
    const bitmap = await createImageBitmap(file)
    const side = Math.min(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = PHOTO_SIZE
    canvas.height = PHOTO_SIZE
    const context = canvas.getContext('2d')
    if (!context) return { ok: false, error: 'unreadable' }
    context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE)
    bitmap.close()
    const toBlob = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85))
    let photo = await toBlob('image/webp')
    if (!photo || photo.type !== 'image/webp') photo = await toBlob('image/jpeg')
    return photo ? { ok: true, photo } : { ok: false, error: 'unreadable' }
  } catch {
    return { ok: false, error: 'unreadable' }
  }
}
