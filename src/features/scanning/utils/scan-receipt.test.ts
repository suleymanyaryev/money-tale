import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { emptyEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import { makePhotoReady } from './make-photo-ready'
import { scanReceipt } from './scan-receipt'
import { scanningFetch } from './scanning-fetch'

vi.mock('./make-photo-ready', () => ({ makePhotoReady: vi.fn() }))
vi.mock('./scanning-fetch', () => ({ scanningFetch: vi.fn() }))

beforeEach(() => {
  vi.mocked(scanningFetch).mockReset()
  vi.mocked(makePhotoReady).mockReset()
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

const scan = (stop = new AbortController().signal) =>
  scanReceipt({
    endpoint: { ...emptyEndpoint, baseUrl: 'https://ai.example/v1', model: 'reader' },
    files: [new Blob(['one']), new Blob(['two'])],
    names: { items: ['Milk'], products: [], categories: [], shops: [] },
    stop,
  })

it('sends every photo in its order, through the fetch of scanning', async () => {
  vi.mocked(makePhotoReady).mockImplementation(async (file) => ({
    mediaType: 'image/jpeg',
    base64: await file.text(),
  }))
  vi.mocked(scanningFetch).mockRejectedValue(new Error('offline'))

  expect(await scan()).toMatchObject({ ok: false })

  const [url, init] = vi.mocked(scanningFetch).mock.calls[0]!
  expect(url).toBe('https://ai.example/v1/chat/completions')
  expect(init.body).toMatch(/base64,one.*base64,two/)
})

it('says that a file cannot be opened, and sends nothing', async () => {
  vi.mocked(makePhotoReady).mockRejectedValue(new Error('not an image'))

  expect(await scan()).toEqual({ ok: false, reason: 'The file could not be opened as a photo.' })
  expect(scanningFetch).not.toHaveBeenCalled()
})

it('sends nothing when it was stopped while the photo was made ready', async () => {
  const photo = Promise.withResolvers<{ mediaType: 'image/jpeg'; base64: string }>()
  vi.mocked(makePhotoReady).mockReturnValue(photo.promise)
  const stop = new AbortController()
  const result = scan(stop.signal)
  stop.abort()
  photo.resolve({ mediaType: 'image/jpeg', base64: 'one' })

  expect(await result).toBeUndefined()
  expect(scanningFetch).not.toHaveBeenCalled()
})

const tooLong = { ok: false, reason: 'The scan took longer than 3 minutes.' }

it('fails after 3 minutes also while a photo is being opened, and sends nothing', async () => {
  vi.mocked(makePhotoReady).mockReturnValue(new Promise(() => {}))
  const ended = vi.fn()
  void scan().then(ended)

  await vi.advanceTimersByTimeAsync(179_000)
  expect(ended).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1000)

  expect(ended).toHaveBeenCalledWith(tooLong)
  expect(scanningFetch).not.toHaveBeenCalled()
})

it('counts the time that a photo took to open', async () => {
  vi.mocked(makePhotoReady).mockImplementation(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 100_000)
    })
    return { mediaType: 'image/jpeg', base64: 'one' }
  })
  vi.mocked(scanningFetch).mockImplementation(
    (_url, { signal }) =>
      new Promise((_resolve, reject) => {
        signal!.addEventListener('abort', () => reject(new Error('Request cancelled')))
      }),
  )
  const result = scan()

  await vi.advanceTimersByTimeAsync(180_000)

  expect(await result).toEqual(tooLong)
  expect(scanningFetch).toHaveBeenCalledOnce()
})

it('ends at once when it is stopped while a photo does not open', async () => {
  vi.mocked(makePhotoReady).mockReturnValue(new Promise(() => {}))
  const stop = new AbortController()
  const result = scan(stop.signal)
  stop.abort()

  expect(await result).toBeUndefined()
})
