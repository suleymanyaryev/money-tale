import type { ScanningEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import { defaultMaxTokens } from './api-style'

/** A refused text has the sentence the user reads. */
export type Checked<T> = { ok: true; value: T } | { ok: false; reason: string }

/** The default is no cap of its own, so that the endpoint is as it was before the cap was typed. */
export function readCap(text: string): Checked<number | null> {
  const cap = /^\d+$/.test(text.trim()) ? Number(text) : 0
  return cap > 0 && Number.isSafeInteger(cap)
    ? { ok: true, value: cap === defaultMaxTokens ? null : cap }
    : { ok: false, reason: 'Type a whole number above zero, in digits only.' }
}

export const capText = (maxTokens: number | null) => String(maxTokens ?? defaultMaxTokens)

/**
 * What a request can carry. The browser throws for another character, which would read as an
 * endpoint that did not answer.
 */
const headerName = /^[\w!#$%&'*+.^`|~-]+$/
const headerValue = /^[ -~]+$/

export function readHeaders(text: string): Checked<Record<string, string>> {
  const headers: Record<string, string> = {}
  for (const [index, line] of text.split('\n').entries()) {
    if (line.trim() === '') {
      continue
    }
    const [name, ...rest] = line.split(':')
    const value = rest.join(':').trim()
    if (!headerName.test(name!.trim()) || !headerValue.test(value)) {
      return {
        ok: false,
        reason: `Line ${index + 1} is not “name: value” in plain Latin characters, with no space in the name.`,
      }
    }
    headers[name!.trim()] = value
  }
  return { ok: true, value: headers }
}

export const headersText = (headers: Record<string, string>) =>
  Object.entries(headers)
    .map(([name, value]) => `${name}: ${value}`)
    .join('\n')

export const isAdvancedSet = ({
  maxTokens,
  extraHeaders,
}: Pick<ScanningEndpoint, 'maxTokens' | 'extraHeaders'>) =>
  maxTokens !== null || Object.keys(extraHeaders).length > 0
