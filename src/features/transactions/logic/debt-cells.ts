import type { CurrencyCode } from '@/shared/money/currencies'
import type { CellChange, CellField, CellReading, GridRow } from './cell-value'
import { readDay } from './days'
import { readMarkerCell } from './marker-cell'
import { originalAmountWord, readOriginalAmount } from './original-amount'
import { dayHelp } from './read-pieces'
import { editableSigned, readSignedAmount } from './signed-amount'

type Lists = Parameters<typeof readMarkerCell>[2] & {
  currency: CurrencyCode
  today: string
  batchDate?: string
  folded?: boolean
}

/** Nothing for a field that holds the same as on any row. */
export function debtCellText(row: GridRow, field: CellField, lists: Lists) {
  if (field === 'amount') {
    return editableSigned(row.amount!, lists.currency)
  }
  if (field === 'more') {
    return [
      originalAmountWord(row),
      row.date !== lists.batchDate && `date:${row.date}`,
      lists.folded && row.note && `; ${row.note}`,
    ]
      .filter(Boolean)
      .join(' ')
  }
  return undefined
}

/** Nothing for a field that is read as on any row. */
export function readDebtCell(
  field: CellField,
  typed: string,
  lists: Lists,
): CellReading | undefined {
  if (field === 'amount') {
    return readAmount(typed, lists)
  }
  if (field === 'people') {
    return readPerson(typed, lists)
  }
  return field === 'more' ? readMore(typed, lists) : undefined
}

function readAmount(typed: string, { currency }: Lists): CellReading {
  if (!typed) {
    return { ok: false, reason: 'A saved amount cannot be cleared.' }
  }
  const amount = readSignedAmount(typed, currency)
  if (!amount.ok) {
    return amount
  }
  return amount.minor > 0
    ? { ok: true, change: { amount: amount.minor, direction: amount.direction } }
    : { ok: false, reason: 'Type an amount above zero.' }
}

function readPerson(typed: string, lists: Lists): CellReading {
  const { ids, reason } = readMarkerCell(typed, 'person', lists)
  if (reason) {
    return { ok: false, reason }
  }
  if (ids.length === 0) {
    return { ok: false, reason: 'Add a person, such as @ali.' }
  }
  return ids.length === 1
    ? { ok: true, change: { personIds: ids } }
    : { ok: false, reason: 'A debt transaction has one person.' }
}

/** A missing `orig:` removes the original amount, and a missing date keeps the day. */
function readMore(typed: string, { currency, today, folded }: Lists): CellReading {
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
  return {
    ok: true,
    change: { ...change, ...(folded && { note: typed.slice(words.length + 1).trim() }) },
  }
}
