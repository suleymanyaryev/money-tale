import type { ScanningEndpoint, TestResult } from '@/shared/receipt-reading/scanning-endpoint'
import { holdsAnswer, imageQuestion } from '../logic/image-question'
import { askEndpoint, type AskFetch } from './ask-endpoint'

/** Asks the model what is in a small image. A failure has the sentence the user reads, also when `signal` ended the request. */
export async function testImageReading(
  fetch: AskFetch,
  endpoint: ScanningEndpoint,
  signal: AbortSignal,
): Promise<TestResult> {
  const reply = await askEndpoint(fetch, endpoint, [imageQuestion], signal)
  if (!reply.ok) {
    return reply
  }
  return holdsAnswer(reply.text)
    ? { ok: true }
    : { ok: false, reason: 'This model does not read images.' }
}
