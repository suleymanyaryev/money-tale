import { isReadyToScan, type SavedEndpoint } from '@/shared/receipt-reading/scanning-endpoint'

export interface EndpointWords {
  tone: 'none' | 'waiting' | 'failed' | 'ready'
  /** What the sign of the dialog says too. */
  state: string
  detail: string
}

/** Where the scanning endpoint stands, in the words of its row in Settings. */
export function endpointWords(endpoint: SavedEndpoint): EndpointWords {
  const { baseUrl, key, model, connectionTest, imageTest } = endpoint
  if (baseUrl === '' && key === '') {
    return { tone: 'none', state: 'Not set up', detail: '' }
  }
  if (connectionTest?.ok === false) {
    return { tone: 'failed', state: 'Connection test failed', detail: connectionTest.reason }
  }
  const host = baseUrl.replace(/^https?:\/\//i, '').split('/', 1)[0]!
  const detail = [host, model].filter(Boolean).join(' · ')
  if (connectionTest && !model) {
    return { tone: 'waiting', state: 'No model chosen', detail }
  }
  if (imageTest?.ok === false) {
    return { tone: 'failed', state: 'Image test failed', detail: imageTest.reason }
  }
  return isReadyToScan(endpoint)
    ? { tone: 'ready', state: 'Ready to scan', detail }
    : { tone: 'waiting', state: 'Set up but not tested', detail }
}
