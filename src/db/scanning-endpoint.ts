import {
  changeEndpoint,
  emptyEndpoint,
  sameConnection,
  type SavedEndpoint,
  type ScanningEndpoint,
  type TestResult,
} from '@/shared/receipt-reading/scanning-endpoint'
import { changeSetting, settingQuery } from './settings'

const endpointKey = 'scanning-endpoint'

export const scanningEndpointQuery = settingQuery(endpointKey)

/** Reads the value of `scanningEndpointQuery`, which has no row until a field is saved. */
export const readEndpoint = (value: string | undefined) =>
  value === undefined ? emptyEndpoint : (JSON.parse(value) as SavedEndpoint)

/** Gives the endpoint as it is saved now, which a live read has only a moment later. */
async function change(next: (saved: SavedEndpoint) => SavedEndpoint) {
  let saved = emptyEndpoint
  await changeSetting(endpointKey, (value) => {
    saved = next(readEndpoint(value))
    return JSON.stringify(saved)
  })
  return saved
}

/** Saves the changed fields and clears what they make untrue. */
export const saveEndpointFields = (fields: Partial<ScanningEndpoint>) =>
  change((saved) => changeEndpoint(saved, fields))

// The result of `testConnection` holds the models too, and they are not kept.
const withoutModels = (result: TestResult): TestResult => (result.ok ? { ok: true } : result)

/** Drops the result when the endpoint was changed since the test of `tested` began. */
export const saveConnectionTest = (tested: ScanningEndpoint, result: TestResult) =>
  change((saved) =>
    sameConnection(saved, tested) ? { ...saved, connectionTest: withoutModels(result) } : saved,
  )

/** Drops the result when the endpoint or its model was changed since the test of `tested` began. */
export const saveImageTest = (tested: ScanningEndpoint, result: TestResult) =>
  change((saved) =>
    sameConnection(saved, tested) && saved.model === tested.model
      ? { ...saved, imageTest: result }
      : saved,
  )
