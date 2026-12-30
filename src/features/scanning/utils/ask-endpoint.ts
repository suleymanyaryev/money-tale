import type { ScanningEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import type { Message, ReplyPart } from '../logic/api-style'
import { apiStyles, chatRequest } from '../logic/chat-request'
import { endpointError, messageIn, noAnswer } from '../logic/endpoint-error'
import { takeEvents } from '../logic/stream-events'

/** The part of `fetch` that scanning uses: the browser's, or the one of the desktop app's core. */
export type AskFetch = (url: string, init: RequestInit) => Promise<Response>

async function readReply(
  body: ReadableStream<Uint8Array>,
  readEvent: (data: string) => ReplyPart,
): Promise<ReplyPart & { text: string }> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  const reply = { text: '', cutOff: false, error: undefined as string | undefined }
  let rest = ''
  for (let done = false; !done;) {
    const chunk = await reader.read()
    done = chunk.done
    // The end closes the last line, which may have no line end of its own.
    const received = done ? `${decoder.decode()}\n` : decoder.decode(chunk.value, { stream: true })
    const taken = takeEvents(rest + received)
    rest = taken.rest
    for (const data of taken.events) {
      const part = readEvent(data)
      reply.text += part.text ?? ''
      reply.cutOff ||= part.cutOff ?? false
      reply.error ??= part.error
    }
  }
  return reply
}

/** Asks the model once. A failure has the sentence the user reads, also when `signal` ended the request. */
export async function askEndpoint(
  fetch: AskFetch,
  endpoint: ScanningEndpoint,
  messages: Message[],
  signal: AbortSignal,
): Promise<{ ok: true; text: string } | { ok: false; reason: string }> {
  const { url, ...init } = chatRequest(endpoint, messages)
  try {
    const response = await fetch(url, { ...init, signal })
    if (!response.ok) {
      const message = messageIn(await response.text())
      const reason = endpointError(message, endpoint.key, response.status)
      return { ok: false, reason }
    }
    const { readEvent } = apiStyles[endpoint.style]
    const { text, cutOff, error } = await readReply(response.body!, (data) =>
      readEvent(data, endpoint.key),
    )
    if (error) {
      return { ok: false, reason: error }
    }
    return cutOff
      ? { ok: false, reason: 'The reply was cut off at the cap on its tokens.' }
      : { ok: true, text }
  } catch {
    return { ok: false, reason: noAnswer }
  }
}
