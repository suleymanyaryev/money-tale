import type { CurrencyCode } from '@/shared/money/currencies'
import type { CellChange, CellReading, GridRow } from './cell-value'
import { readDay } from './days'
import { originalAmountWord, readOriginalAmount } from './original-amount'
import { dayHelp } from './read-pieces'

interface Lists {
  currency: CurrencyCode
  today: string
  batchDate?: string
  folded?: boolean
}

/** What the More cell of a debt transaction holds. */
export const debtMoreText = (row: GridRow, { batchDate, folded }: Lists) =>
  [
    originalAmountWord(row),
    row.date !== batchDate && `date:${row.date}`,
    folded && row.note && `; ${row.note}`,
  ]
    .filter(Boolean)
    .join(' ')

/** A missing `orig:` removes the original amount, and a missing date keeps the day. */
export function readDebtMore(typed: string, { currency, today, folded }: Lists): CellReading {
  // The note runs to the end, as in the quick line, so its words are not read.
  const words = folded ? typed.split(';', 1)[0]! : typed
  const change: CellChange = { originalAmount: null, originalCurrency: null }
  for (const word of words.split(/\s+/).filter(Boolean)) {
    if (word.startsWith('orig:') && change.originalAmount === null) {
      const original = readOriginalAmount(word.slice('orig:'.length), currency)
      if (!original.ok) {
        return original
      }
      change.originalAmount = original.minor
      change.originalCurrency = original.currency
    } else if (word.startsWith('date:') && change.date === undefined) {
      const date = readDay(word.slice('date:'.length), today)
      if (!date) {
        return { ok: false, reason: dayHelp }
      }
      change.date = date
    } else {
      return {
        ok: false,
        reason: folded ? 'Only orig:, date: and ; go in More.' : 'Only orig: and date: go in More.',
      }
    }
  }
  const note = typed.slice(words.length + 1).trim()
  return { ok: true, change: { ...change, ...(folded && { note }) } }
}
