import { unsignedAmount } from '@/shared/money/amount-text'
import type { CurrencyCode } from '@/shared/money/currencies'

export interface Balance {
  currency: CurrencyCode
  /** Above zero the person owes the user, below zero the user owes the person. */
  debt: number
}

export function balanceWords({ currency, debt }: Balance) {
  if (debt === 0) {
    return 'nothing owed'
  }
  return `${debt > 0 ? 'owes you' : 'you owe'} ${unsignedAmount(debt, currency)}`
}
