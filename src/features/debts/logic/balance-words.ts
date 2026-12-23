import type { CurrencyCode } from '@/shared/money/currencies'
import { formatAmount } from '@/shared/money/money'

export interface Balance {
  currency: CurrencyCode
  /** Above zero the person owes the user, below zero the user owes the person. */
  debt: number
}

export const balanceWords = ({ currency, debt }: Balance) =>
  `${debt > 0 ? 'owes you' : 'you owe'} ${formatAmount(Math.abs(debt), currency)} ${currency}`
