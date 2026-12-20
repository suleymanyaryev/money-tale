import type { CurrencyCode } from '@/shared/money/currencies'

export interface RateValues {
  currency: CurrencyCode
  rate: string
  startDate: string
}

export interface RateDraft {
  currency: CurrencyCode
  rate: number
  startDate: string
}

export type RateFormResult =
  { ok: true; draft: RateDraft } | { ok: false; errors: { rate?: string; startDate?: string } }

export function checkRateForm({ currency, rate, startDate }: RateValues): RateFormResult {
  // A rate is the only decimal number in the data, so it is read as one.
  const typed = rate.replaceAll(/\s/g, '')
  const value = Number(typed.replace(',', '.'))
  let rateError
  if (!/^-?\d+(?:[.,]\d+)?$/.test(typed)) {
    rateError = 'Type a number, such as 19.5.'
  } else if (value <= 0) {
    rateError = 'A rate must be above zero.'
  }

  if (startDate && !rateError) {
    return { ok: true, draft: { currency, rate: value, startDate } }
  }
  return {
    ok: false,
    errors: {
      rate: rateError,
      startDate: startDate ? undefined : 'Pick the day the rate starts.',
    },
  }
}
