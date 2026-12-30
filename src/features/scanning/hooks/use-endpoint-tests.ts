import { useEffect, useRef, useState } from 'react'
import { saveConnectionTest, saveEndpointFields, saveImageTest } from '@/db/scanning-endpoint'
import {
  sameConnection,
  type SavedEndpoint,
  type ScanningEndpoint,
} from '@/shared/receipt-reading/scanning-endpoint'
import { attempt } from '@/shared/undo/undo-actions'
import type { ListedModel } from '../logic/api-style'
import { isFilled } from '../logic/endpoint-steps'
import { scanningFetch } from '../utils/scanning-fetch'
import { testConnection } from '../utils/test-connection'
import { testImageReading } from '../utils/test-image-reading'
import { withTimeLimit } from '../utils/with-time-limit'

const connectionLimit = 30_000
// A thinking model takes its time, also for a small image.
const imageLimit = 120_000

/** Undefined once a write that failed is reported. */
async function saved(write: () => Promise<SavedEndpoint>): Promise<SavedEndpoint | undefined> {
  let endpoint: SavedEndpoint | undefined
  await attempt('Could not save the scanning endpoint', async () => {
    endpoint = await write()
  })
  return endpoint
}

const askConnection = (endpoint: ScanningEndpoint) =>
  withTimeLimit(connectionLimit, (signal) => testConnection(scanningFetch, endpoint, signal))

export interface EndpointTests {
  /** The models of this connection. Without `models` they could not be asked for. */
  list: { models?: ListedModel[] } | undefined
  connectionRuns: boolean
  imageRuns: boolean
  save: (fields: Partial<ScanningEndpoint>) => void
  /** Saves the fields and tests what is saved then. True when that passed and still holds. */
  runConnectionTest: (fields: Partial<ScanningEndpoint>) => Promise<boolean>
  runImageTest: (fields: Partial<ScanningEndpoint>) => Promise<void>
}

/**
 * The tests of this tab. They run on when the dialog closes, since a result is saved only for the
 * endpoint that was tested. So is what shows here: each belongs to the endpoint it was asked of.
 */
export function useEndpointTests(
  endpoint: SavedEndpoint | undefined,
  isOpen: boolean,
): EndpointTests {
  const [connectionRun, setConnectionRun] = useState<SavedEndpoint>()
  const [imageRun, setImageRun] = useState<SavedEndpoint>()
  const [asked, setAsked] = useState<{ endpoint: SavedEndpoint; models?: ListedModel[] }>()
  const isSame = (other: SavedEndpoint | undefined) =>
    endpoint !== undefined && other !== undefined && sameConnection(other, endpoint)
  const list = isSame(asked?.endpoint) ? asked : undefined
  const connectionRuns = isSame(connectionRun)

  // The list is not saved, so after a restart it is asked for again. That is no test: an answer that
  // does not come leaves a ready endpoint ready.
  const unlisted =
    !list && !connectionRuns && isOpen && endpoint?.connectionTest?.ok ? endpoint : undefined
  const askingRef = useRef<SavedEndpoint>(undefined)
  useEffect(() => {
    // Another field may change while the list is on its way, and does not ask for it again.
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- Not only opening the dialog asks: another tab may pass the test while it is open.
    if (!unlisted || (askingRef.current && sameConnection(askingRef.current, unlisted))) {
      return
    }
    askingRef.current = unlisted
    void askConnection(unlisted).then((result) => {
      const models = result.ok ? result.models : undefined
      if (askingRef.current === unlisted) {
        askingRef.current = undefined
      }
      setAsked((now) =>
        now && sameConnection(now.endpoint, unlisted) ? now : { endpoint: unlisted, models },
      )
    })
  }, [unlisted])

  return {
    list,
    connectionRuns,
    imageRuns: imageRun?.model === endpoint?.model && isSame(imageRun),
    save: (fields) => void saved(() => saveEndpointFields(fields)),
    runConnectionTest: async (fields) => {
      const tested = await saved(() => saveEndpointFields(fields))
      if (!tested || !isFilled(tested)) {
        return false
      }
      setConnectionRun(tested)
      const result = await askConnection(tested)
      if (result.ok) {
        setAsked({ endpoint: tested, models: result.models })
      }
      const now = await saved(() => saveConnectionTest(tested, result))
      setConnectionRun((run) => (run === tested ? undefined : run))
      return result.ok && now !== undefined && sameConnection(now, tested)
    },
    runImageTest: async (fields) => {
      const tested = await saved(() => saveEndpointFields(fields))
      if (!tested?.model) {
        return
      }
      setImageRun(tested)
      const result = await withTimeLimit(imageLimit, (signal) =>
        testImageReading(scanningFetch, tested, signal),
      )
      await saved(() => saveImageTest(tested, result))
      setImageRun((run) => (run === tested ? undefined : run))
    },
  }
}
