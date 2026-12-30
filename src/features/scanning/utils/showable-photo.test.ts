import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { decodeHeic } from './decode-heic'
import { showablePhoto } from './showable-photo'

vi.mock('./decode-heic', () => ({ decodeHeic: vi.fn() }))

const openFile = vi.fn<(file: Blob) => Promise<{ close: () => void }>>()
const jpeg = new Blob(['jpeg'])
// Its name and its type are wrong.
const start = Uint8Array.of(0, 0, 0, 16, ...new TextEncoder().encode('ftypheic'), 0, 0, 0, 0)
const heic = () => new File([start], 'photo.jpg', { type: 'image/jpeg' })

beforeEach(() => {
  vi.mocked(decodeHeic).mockReset().mockResolvedValue(jpeg)
  openFile.mockReset().mockRejectedValue(new Error('cannot be decoded'))
  vi.stubGlobal('createImageBitmap', openFile)
})
afterEach(() => vi.unstubAllGlobals())

it('gives a file that is no HEIC as it is', async () => {
  const file = new Blob(['a photo'], { type: 'image/heic' })

  expect(await showablePhoto(file)).toBe(file)
  expect(decodeHeic).not.toHaveBeenCalled()
})

it('gives a HEIC as it is where the browser opens it', async () => {
  openFile.mockResolvedValue({ close: vi.fn() })
  const file = heic()

  expect(await showablePhoto(file)).toBe(file)
  expect(decodeHeic).not.toHaveBeenCalled()
})

it('decodes a HEIC once where the browser does not open it', async () => {
  const file = heic()

  expect(await Promise.all([showablePhoto(file), showablePhoto(file)])).toEqual([jpeg, jpeg])
  expect(await showablePhoto(file)).toBe(jpeg)
  expect(decodeHeic).toHaveBeenCalledTimes(1)
})

it('tries again after a failure', async () => {
  vi.mocked(decodeHeic).mockRejectedValueOnce(new Error('no decoder'))
  const file = heic()

  await expect(showablePhoto(file)).rejects.toThrow('no decoder')
  expect(await showablePhoto(file)).toBe(jpeg)
})
