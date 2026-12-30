import { parsed } from './parsed'

const longestMessage = 300

export const noAnswer = 'The endpoint did not answer. Check the connection and the base URL.'
export const refused = 'The model refused to read this photo.'

interface ErrorBody {
  error?: unknown
  message?: unknown
}

/** The message in the body of an error, in the shapes that the endpoints use. */
export function messageIn(body: string): string | undefined {
  const reply = parsed(body) as ErrorBody | null | undefined
  const error = reply?.error
  const nested = error as { message?: unknown; metadata?: { raw?: unknown } | null } | null
  const candidates = [
    providersMessage(nested?.metadata?.raw),
    nested?.message,
    error,
    reply?.message,
  ]
  return candidates.find((message) => typeof message === 'string')
}

/**
 * OpenRouter's own message is only "Provider returned error". What the provider behind it answered
 * is beside it, as a sentence or as a body of its own.
 */
function providersMessage(raw: unknown) {
  if (typeof raw !== 'string') {
    return undefined
  }
  return messageIn(raw) ?? (/^\s*([<[{]|$)/.test(raw) ? undefined : raw)
}

/** The sentence the user reads when the endpoint answers with an error. Some repeat the key, which it leaves out. */
export function endpointError(message: string | undefined, key: string, status?: number) {
  const code = status === undefined ? '' : ` (${status})`
  const start = `The endpoint answered with an error${code}`
  if (!message) {
    return `${start}.`
  }
  // Before the cut, which could leave a part of the key.
  const safe = key ? message.replaceAll(key, '…') : message
  const short = safe.length > longestMessage ? `${safe.slice(0, longestMessage)}…` : safe
  return `${start}: ${short}${/[.!?…]$/.test(short) ? '' : '.'}`
}
