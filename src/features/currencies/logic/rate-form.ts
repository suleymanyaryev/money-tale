import { whyNotDate } from '@/shared/date/calendar-date'
import type { CurrencyCode } from '@/shared/money/currencies'
import { parseRate } from '@/shared/money/rate'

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
  const typed = parseRate(rate)
  const refusedDate = startDate ? whyNotDate(startDate) : 'Pick the day the rate starts.'
  if (!refusedDate && typed.ok) {
    return { ok: true, draft: { currency, rate: typed.rate, startDate } }
  }
  return {
    ok: false,
    errors: {
      rate: typed.ok ? undefined : typed.reason,
      startDate: refusedDate,
    },
  }
}
