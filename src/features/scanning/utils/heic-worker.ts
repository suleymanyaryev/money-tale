// As an address, so that the build copies the file and does not change it: its licence asks that it
// can be replaced.
import decoderUrl from 'libheif-js/libheif-wasm/libheif-bundle.mjs?url'

interface HeicImage {
  is_primary(): boolean
  get_width(): number
  get_height(): number
  /** Fills the pixels, turned upright. Null when it cannot. */
  display(pixels: ImageData, done: (filled: ImageData | null) => void): void
}

interface Decoder {
  default: () => { HeifDecoder: new () => { decode(file: Uint8Array): HeicImage[] } }
}

async function toJpeg(file: Blob) {
  const { default: start } = (await import(/* @vite-ignore */ decoderUrl)) as Decoder
  const images = new (start().HeifDecoder)().decode(new Uint8Array(await file.arrayBuffer()))
  const image = images.find((one) => one.is_primary())
  if (!image) {
    throw new Error('No image in the file')
  }
  const pixels = new ImageData(image.get_width(), image.get_height())
  const filled = await new Promise((resolve) => image.display(pixels, resolve))
  if (!filled) {
    throw new Error('The image could not be decoded')
  }
  const canvas = new OffscreenCanvas(pixels.width, pixels.height)
  canvas.getContext('2d')!.putImageData(pixels, 0, 0)
  return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 })
}

globalThis.addEventListener('message', ({ data }: MessageEvent<Blob>) => {
  toJpeg(data).then(
    (jpeg) => globalThis.postMessage(jpeg),
    (error: unknown) => {
      console.error('Could not decode the HEIC', error)
      globalThis.postMessage(undefined)
    },
  )
})
