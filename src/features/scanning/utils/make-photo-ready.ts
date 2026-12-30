import type { Photo } from '../logic/api-style'
import { photoSize } from '../logic/photo-size'
import { showablePhoto } from './showable-photo'

/** The photo as it is sent: smaller when it is large, and as JPEG. The browser turns it upright by itself. */
export async function makePhotoReady(file: Blob): Promise<Photo> {
  const image = await createImageBitmap(await showablePhoto(file))
  const canvas = document.createElement('canvas')
  const { width, height } = photoSize(image)
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d')!.drawImage(image, 0, 0, width, height)
  image.close()
  const url = canvas.toDataURL('image/jpeg', 0.8)
  return { mediaType: 'image/jpeg', base64: url.slice(url.indexOf(',') + 1) }
}
