import { isHeic } from '../logic/is-heic'

/** Held only as long as the file is. */
const shown = new WeakMap<Blob, Promise<Blob>>()

/**
 * The photo as this browser can show it: the file itself, or a JPEG of a HEIC that the browser does
 * not open. A file is decoded once, whoever asks. Rejects when a HEIC cannot be decoded.
 */
export function showablePhoto(file: Blob) {
  const known = shown.get(file)
  if (known) {
    return known
  }
  const photo = open(file)
  shown.set(file, photo)
  // The decoder may not have loaded, and "Scan again" has the same file.
  photo.catch(() => shown.delete(file))
  return photo
}

async function open(file: Blob) {
  // The web view of the desktop app opens HEIC. `isDesktopApp` would be read too late here: the
  // build would leave out the import below and still copy the decoder into the app.
  if (
    import.meta.env.MODE === 'desktop' ||
    !isHeic(new Uint8Array(await file.slice(0, 256).arrayBuffer()))
  ) {
    return file
  }
  try {
    const image = await createImageBitmap(file)
    image.close()
    return file
  } catch {
    const { decodeHeic } = await import('./decode-heic')
    return decodeHeic(file)
  }
}
