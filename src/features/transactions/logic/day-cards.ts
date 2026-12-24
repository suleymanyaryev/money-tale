import type { PeriodOrNone } from '@/shared/date/period'
import type { QuantityOrNone } from '@/shared/quantity/quantity'
import { dateOf, shiftDay } from './days'
import { dayEntries, type DayEntry, type Folding } from './day-entries'
import type { OriginalAmount } from './original-amount'
import { rowValue } from './row-value'

/** The original amount is signed like the amount. */
export interface ListedTransaction extends QuantityOrNone, PeriodOrNone, OriginalAmount {
  id: string
  date: string
  walletId: string
  /** Signed minor units of the wallet's currency. */
  amount: number
  rate: number
  /** 1 when the user typed the rate. 0 or null when it came from the rate list. */
  rateTyped: number | null
  categoryId: string | null
  itemId: string | null
  /** Its item is `itemId`. */
  productId: string | null
  personIds: string[]
  eventId: string | null
  shopId: string | null
  tagIds: string[]
  note: string
  toFinish: number
  /** Signed like the amount. */
  priceBeforeDiscount: number | null
  /** 1 for money back in an expense category. */
  refund: number
  createdAt: string
  receiptId: string | null
  /** The line's place in its receipt. */
  position: number | null
  /** Shared by the rows of one transfer. */
  transferId: string | null
}

export interface MonthTransaction extends ListedTransaction {
  /** Of the other half, when the row is half of a transfer. */
  otherId: string | null
  otherWalletId: string | null
  otherAmount: number | null
}

export interface DayCard {
  date: string
  day: string
  /** Today, Yesterday or the weekday. */
  title: string
  monthYear: string
  /** In the main currency at each row's own stored rate, or in the wallet's currency. */
  total: number
  rows: MonthTransaction[]
  /** The same rows, with those of a receipt or of a transfer together. */
  entries: DayEntry[]
}

function titleOf(date: string, today: string) {
  if (date === today) {
    return 'Today'
  }
  if (date === shiftDay(today, -1)) {
    return 'Yesterday'
  }
  return dateOf(date).toLocaleDateString('en-GB', { weekday: 'long' })
}

/** Groups rows that are already in order. A day is where its first row is. */
export function dayCards(
  rows: MonthTransaction[],
  today: string,
  inMain: boolean,
  folding: Folding,
): DayCard[] {
  const cards: Omit<DayCard, 'entries'>[] = []
  for (const row of rows) {
    let card = cards.find((candidate) => candidate.date === row.date)
    if (!card) {
      const moment = dateOf(row.date)
      card = {
        date: row.date,
        day: String(moment.getDate()),
        title: titleOf(row.date, today),
        monthYear: moment.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
        total: 0,
        rows: [],
      }
      cards.push(card)
    }
    card.rows.push(row)
    card.total += rowValue(row, inMain)
  }
  return cards.map((card) => ({
    ...card,
    entries: dayEntries(card.rows, { ...folding, inMain }),
  }))
}
