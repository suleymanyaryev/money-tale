import { convertMinor } from '@/shared/money/money'
import { dateOf, shiftDay } from './days'

export interface ListedTransaction {
  id: string
  date: string
  walletId: string
  /** Signed minor units of the wallet's currency. */
  amount: number
  rate: number
  categoryId: string | null
  note: string
  toFinish: number
  createdAt: string
}

export interface DayCard {
  date: string
  day: string
  /** Today, Yesterday or the weekday. */
  title: string
  monthYear: string
  /** In the main currency, each row at its own stored rate. */
  total: number
  rows: ListedTransaction[]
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
export function dayCards(rows: ListedTransaction[], today: string): DayCard[] {
  const cards: DayCard[] = []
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
    card.total += convertMinor(row.amount, row.rate)
  }
  return cards
}
