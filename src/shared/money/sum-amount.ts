import type { CurrencyCode } from './currencies'
import { parseAmount, type ParsedAmount } from './money'

/** Each part is parsed on its own and the minor units are added, so no decimal number is summed. */
export function sumAmount(text: string, currency: CurrencyCode): ParsedAmount {
  let minor = 0
  for (const part of text.split('+')) {
    const parsed = parseAmount(part, currency)
    if (!parsed.ok) {
      return parsed
    }
    minor += parsed.minor
  }
  return { ok: true, minor }
}
