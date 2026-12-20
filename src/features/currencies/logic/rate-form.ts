import type { CurrencyCode } from '@/shared/money/currencies'

interface RateForm {
  currency: CurrencyCode
  rate: string
  startDate: string
}

export type RateFormResult =
  | { ok: true; draft: { currency: CurrencyCode; rate: number; startDate: string } }
  | { ok: false; errors: { rate?: string; startDate?: string } }

/** A rate is the only decimal number in the data, so it is read as one. */
function readRate(text: string) {
  const typed = text.replaceAll(/\s/g, '')
  if (!/^-?\d+(?:[.,]\d+)?$/.test(typed)) {
    return { ok: false as const, error: 'Type a number, such as 19.5.' }
  }
  const rate = Number(typed.replace(',', '.'))
  return rate > 0
    ? { ok: true as const, rate }
    : { ok: false as const, error: 'A rate must be above zero.' }
}

export function checkRateForm({ currency, rate, startDate }: RateForm): RateFormResult {
  const read = readRate(rate)
  if (startDate && read.ok) {
    return { ok: true, draft: { currency, rate: read.rate, startDate } }
  }
  return {
    ok: false,
    errors: {
      rate: read.ok ? undefined : read.error,
      startDate: startDate ? undefined : 'Pick the day the rate starts.',
    },
  }
}
