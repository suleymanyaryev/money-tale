import { whyNotDate } from '@/shared/date/calendar-date'
import type { CurrencyCode } from '@/shared/money/currencies'
import { parseAmount } from '@/shared/money/money'

export interface SettleValues {
  walletId: string
  amount: string
  date: string
  note: string
}

export interface SettleDraft {
  walletId: string
  /** Whole minor units, above zero. */
  amount: number
  date: string
  note: string
}

export type SettleFormResult =
  { ok: true; draft: SettleDraft } | { ok: false; errors: { amount?: string; date?: string } }

export function checkSettleForm(values: SettleValues, currency: CurrencyCode): SettleFormResult {
  const amount = parseAmount(values.amount, currency)
  if (!amount.ok) {
    return { ok: false, errors: { amount: amount.reason } }
  }
  if (amount.minor <= 0) {
    return { ok: false, errors: { amount: 'Type an amount above zero.' } }
  }
  const refusedDate = whyNotDate(values.date)
  return refusedDate
    ? { ok: false, errors: { date: refusedDate } }
    : { ok: true, draft: { ...values, note: values.note.trim(), amount: amount.minor } }
}
