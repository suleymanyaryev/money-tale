import type { ScanningEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import { anthropicStyle } from './anthropic-style'
import type { ApiStyle, Message } from './api-style'
import { openaiStyle } from './openai-style'

export const apiStyles: Record<ScanningEndpoint['style'], ApiStyle> = {
  anthropic: anthropicStyle,
  openai: openaiStyle,
}

/** The extra headers come last. With one case for all names, they replace a header and do not join it. */
export function headersOf({ style, key, extraHeaders }: ScanningEndpoint) {
  const headers = apiStyles[style].headers(key)
  for (const [name, value] of Object.entries(extraHeaders)) {
    headers[name.toLowerCase()] = value
  }
  return headers
}

export const urlOf = ({ baseUrl }: ScanningEndpoint, path: string) =>
  `${baseUrl.replace(/\/$/, '')}/${path}`

export function chatRequest(endpoint: ScanningEndpoint, messages: Message[]) {
  const { path, body } = apiStyles[endpoint.style]
  return {
    url: urlOf(endpoint, path),
    method: 'POST',
    headers: headersOf(endpoint),
    body: JSON.stringify(body(endpoint, messages)),
  }
}
