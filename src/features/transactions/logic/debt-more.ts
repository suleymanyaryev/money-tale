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

export const debtMoreText = (row: GridRow, { batchDate, folded }: Lists) =>
  [
    originalAmountWord(row),
    row.date !== batchDate && `date:${row.date}`,
    folded && row.note && `; ${row.note}`,
  ]
    .filter(Boolean)
    .join(' ')

/** A word of a kind that `earlier` already has is refused. */
function readWord(
  word: string,
  earlier: CellChange,
  { currency, today, folded }: Lists,
): CellReading {
  if (word.startsWith('orig:') && !earlier.originalAmount) {
    const original = readOriginalAmount(word.slice('orig:'.length), currency)
    return original.ok
      ? {
          ok: true,
          change: { originalAmount: original.minor, originalCurrency: original.currency },
        }
      : original
  }
  if (word.startsWith('date:') && !earlier.date) {
    const date = readDay(word.slice('date:'.length), today)
    return date ? { ok: true, change: { date } } : { ok: false, reason: dayHelp }
  }
  return {
    ok: false,
    reason: folded ? 'Only orig:, date: and ; go in More.' : 'Only orig: and date: go in More.',
  }
}

/** A missing `orig:` removes the original amount, and a missing date keeps the day. */
export function readDebtMore(typed: string, lists: Lists): CellReading {
  // The note runs to the end, as in the quick line, so its words are not read.
  const beforeNote = lists.folded ? typed.split(';', 1)[0]! : typed
  const change: CellChange = { originalAmount: null, originalCurrency: null }
  const words = beforeNote.split(/\s+/).filter(Boolean)
  for (const word of words) {
    const reading = readWord(word, change, lists)
    if (!reading.ok) {
      return reading
    }
    Object.assign(change, reading.change)
  }
  if (lists.folded) {
    change.note = typed.slice(beforeNote.length + 1).trim()
  }
  return { ok: true, change }
}
