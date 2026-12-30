import type { Reading } from '@/shared/receipt-reading/reading'
import type { ScanningEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import type { Message, Photo } from '../logic/api-style'
import { checkReply } from '../logic/check-reply'
import { correctionPrompt, scanPrompt, type Names } from '../logic/prompt'
import { askEndpoint, type AskFetch } from './ask-endpoint'

interface Scan {
  fetch: AskFetch
  endpoint: ScanningEndpoint
  /** All photos of one receipt, in their order. */
  photos: Photo[]
  names: Names
  /** Ends the scan. */
  stop: AbortSignal
  /** Ends it as a failure. */
  limit: AbortSignal
}

type ScanResult = { ok: true; reading: Reading } | { ok: false; reason: string }

export const tookTooLong = { ok: false as const, reason: 'The scan took longer than 3 minutes.' }

/** Asks for the reading, and once more when the reply has a wrong format. */
async function askForReading(
  { fetch, endpoint, photos, names }: Scan,
  signal: AbortSignal,
): Promise<ScanResult> {
  const question: Message = { role: 'user', text: scanPrompt(names), photos }
  const first = await askEndpoint(fetch, endpoint, [question], signal)
  if (!first.ok) {
    return first
  }
  const checked = checkReply(first.text)
  if (checked.ok) {
    return checked
  }
  const conversation: Message[] = [
    question,
    // Endpoints refuse a message with no text.
    { role: 'assistant', text: first.text || '(empty)' },
    { role: 'user', text: correctionPrompt(checked.reason) },
  ]
  const second = await askEndpoint(fetch, endpoint, conversation, signal)
  if (!second.ok) {
    return second
  }
  const checkedAgain = checkReply(second.text)
  return checkedAgain.ok
    ? checkedAgain
    : { ok: false, reason: 'The model replied twice in a format that the app cannot read.' }
}

/** Reads one receipt from its photos. Undefined when `stop` ended the scan. */
export async function readReceipt(scan: Scan): Promise<ScanResult | undefined> {
  const result = await askForReading(scan, AbortSignal.any([scan.stop, scan.limit]))
  // Asked of the signals, not of the error: the desktop app's fetch rejects with another one.
  if (scan.stop.aborted) {
    return undefined
  }
  return !result.ok && scan.limit.aborted ? tookTooLong : result
}
