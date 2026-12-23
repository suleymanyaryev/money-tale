import type { CurrencyCode } from './currencies'
import { parseAmount, type ParsedAmount } from './money'

/** Each part is parsed on its own and the minor units are added, so no decimal number is summed. */
export function sumAmount(text: string, currency: CurrencyCode): ParsedAmount {
  const parts = text.split('+')
  // An empty part would read as zero, so a typed sign such as +12.50 would be dropped unseen.
  if (parts.length > 1 && parts.some((part) => !part.trim() || part.includes('-'))) {
    return {
      ok: false,
      reason: 'Type a number, such as 1840.50, or a sum, such as 300+80+20.',
    }
  }
  let minor = 0
  for (const part of parts) {
    const parsed = parseAmount(part, currency)
    if (!parsed.ok) {
      return parsed
    }
    minor += parsed.minor
  }
  return { ok: true, minor }
}
