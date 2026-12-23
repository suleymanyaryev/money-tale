import { unsignedAmount } from '@/shared/money/amount-text'
import type { CurrencyCode } from '@/shared/money/currencies'

export interface DebtTransaction {
  id: string
  date: string
  /** What it counts for the debt, signed: below zero it went out to the person. */
  amount: number
  currency: CurrencyCode
  note: string | null
}

export interface HistoryLine extends DebtTransaction {
  words: string
  /** The balance of its currency after it. Above zero the person owes the user. */
  after: number
}

function wordsOf(before: number, amount: number, currency: CurrencyCode) {
  const [opens, closes] = amount < 0 ? ['lent', 'paid back'] : ['borrowed', 'got back']
  // The balance and the amount have the same sign when the amount brings the balance to zero.
  const closed = before * amount > 0 ? Math.min(Math.abs(before), Math.abs(amount)) : 0
  const opened = Math.abs(amount) - closed
  return [
    closed > 0 && `${closes} ${unsignedAmount(closed, currency)}`,
    opened > 0 && `${opens} ${unsignedAmount(opened, currency)}`,
  ]
    .filter(Boolean)
    .join(', ')
}

/** Takes the transactions of one person in date and entering order, and gives them newest first. */
export function debtHistory(transactions: DebtTransaction[]): HistoryLine[] {
  const balances = new Map<CurrencyCode, number>()
  return transactions
    .map((transaction) => {
      const { amount, currency } = transaction
      const before = balances.get(currency) ?? 0
      const after = before - amount
      balances.set(currency, after)
      return { ...transaction, words: wordsOf(before, amount, currency), after }
    })
    .toReversed()
}
