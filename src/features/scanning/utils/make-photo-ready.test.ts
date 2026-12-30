import { afterEach, expect, it, vi } from 'vitest'
import { makePhotoReady } from './make-photo-ready'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

// The unit tests have no canvas, so this proves only what is asked of it. The end-to-end test draws.
it('draws a large photo smaller and gives it as JPEG at quality 80', async () => {
  const image = { width: 4096, height: 3072, close: vi.fn() }
  vi.stubGlobal('createImageBitmap', () => Promise.resolve(image))
  const drawImage = vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage,
  } as unknown as ReturnType<HTMLCanvasElement['getContext']>)
  const toDataUrl = vi
    .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
    .mockReturnValue('data:image/jpeg;base64,AAAA')

  expect(await makePhotoReady(new Blob())).toEqual({ mediaType: 'image/jpeg', base64: 'AAAA' })
  expect(drawImage).toHaveBeenCalledWith(image, 0, 0, 2048, 1536)
  expect(toDataUrl).toHaveBeenCalledWith('image/jpeg', 0.8)
})
