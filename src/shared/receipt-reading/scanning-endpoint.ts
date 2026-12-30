/** Where a scan is sent, and how. */
export interface ScanningEndpoint {
  style: 'anthropic' | 'openai'
  /** Up to and including its version part, such as `https://api.openai.com/v1`. */
  baseUrl: string
  key: string
  model: string
  /** Null is "Provider default". */
  effort: string | null
  /** The most tokens a reply may take, thinking included. Null is `defaultMaxTokens`. */
  maxTokens: number | null
  extraHeaders: Record<string, string>
}

/** A failure has the sentence the user reads. */
export type TestResult = { ok: true } | { ok: false; reason: string }

/** The scanning endpoint as this device keeps it. A field that is not set is empty. */
export interface SavedEndpoint extends ScanningEndpoint {
  /** Null until the test has run on these fields. */
  connectionTest: TestResult | null
  imageTest: TestResult | null
}

export const emptyEndpoint: SavedEndpoint = {
  style: 'openai',
  baseUrl: '',
  key: '',
  model: '',
  effort: null,
  maxTokens: null,
  extraHeaders: {},
  connectionTest: null,
  imageTest: null,
}

export const sameConnection = (a: ScanningEndpoint, b: ScanningEndpoint) =>
  a.style === b.style && a.baseUrl === b.baseUrl && a.key === b.key

/** Clears what the change makes untrue: a model and a test belong to the endpoint they came from. */
export function changeEndpoint(
  old: SavedEndpoint,
  change: Partial<ScanningEndpoint>,
): SavedEndpoint {
  const changed = { ...old, ...change }
  if (!sameConnection(old, changed)) {
    return { ...changed, model: '', connectionTest: null, imageTest: null }
  }
  return changed.model === old.model ? changed : { ...changed, imageTest: null }
}

export const isReadyToScan = ({ model, connectionTest, imageTest }: SavedEndpoint) =>
  model !== '' && connectionTest?.ok === true && imageTest?.ok === true
