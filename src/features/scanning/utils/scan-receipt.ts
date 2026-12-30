import type { ScanningEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import type { Names } from '../logic/prompt'
import { makePhotoReady } from './make-photo-ready'
import { readReceipt, tookTooLong } from './read-receipt'
import { scanningFetch } from './scanning-fetch'
import { withTimeLimit } from './with-time-limit'

const timeLimit = 3 * 60 * 1000

interface ChosenReceipt {
  endpoint: ScanningEndpoint
  /** All photos of one receipt, in their order. */
  files: Blob[]
  names: Names
  /** Ends the scan. */
  stop: AbortSignal
}

/** Opening a photo cannot be ended, only no longer waited for: the decoder of a HEIC may never load. */
const rejectAtEndOf = (signal: AbortSignal) =>
  new Promise<never>((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('The scan has ended')))
  })

/** Reads one receipt from its files. A failure has the sentence the user reads. Undefined when `stop` ended the scan. */
export const scanReceipt = ({ files, ...scan }: ChosenReceipt) =>
  withTimeLimit(timeLimit, async (limit) => {
    // Any file can be chosen, and a browser cannot open every kind of photo.
    const photos = await Promise.race([
      Promise.all(files.map((file) => makePhotoReady(file))),
      rejectAtEndOf(AbortSignal.any([scan.stop, limit])),
    ]).catch(() => undefined)
    if (scan.stop.aborted) {
      return undefined
    }
    if (limit.aborted) {
      return tookTooLong
    }
    return photos
      ? readReceipt({ ...scan, photos, limit, fetch: scanningFetch })
      : { ok: false as const, reason: 'The file could not be opened as a photo.' }
  })
