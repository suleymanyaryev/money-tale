import { currencies } from '@/shared/money/currencies'
import { parseAmount } from '@/shared/money/money'
import { periodProblem } from '@/shared/date/period'
import { isRealDay } from './days'
import { limitMarkers, type Filter, type LimitField } from './filters'
import { periodText, readPeriod } from './period'

type LimitReading = { value: string } | { reason: string }

/** An amount stays as typed. It is read again in the currency of each wallet. */
export function readLimit(
  field: LimitField,
  typed: string,
  /** Stands before the examples in a reason. The form has none. */
  marker = limitMarkers[field],
): LimitReading {
  if (field === 'period') {
    const read = readPeriod(typed)
    return read.ok ? { value: periodText(read.period) } : read
  }
  if (field === 'from' || field === 'to') {
    const isReal = isRealDay(typed) || !periodProblem(typed, typed)
    return isReal
      ? { value: typed }
      : { reason: `Type a real day or month, such as ${marker}2026-10-15 or ${marker}2026-10.` }
  }
  const read = readUnsigned(typed, `Type an amount without a sign, such as ${marker}50.`)
  return read.ok ? { value: typed } : read
}

/** `50..100`. Undefined for a word that is not meant as two amounts. */
export function readAmountRange(
  word: string,
): { filters: Filter[] } | { reason: string } | undefined {
  if (!/^[-−]?\d.*\.\.|^\.\.\d/.test(word)) {
    return undefined
  }
  const [min, max] = word.split(/\.\.(.*)/) as [string, string]
  const help = 'Type two amounts without a sign, such as 50..100.'
  const least = readUnsigned(min, help)
  if (!least.ok) {
    return least
  }
  const most = readUnsigned(max, help)
  if (!most.ok) {
    return most
  }
  return least.minor > most.minor
    ? { reason: 'Type the smaller amount first, such as 50..100.' }
    : {
        filters: [
          { field: 'min', value: min },
          { field: 'max', value: max },
        ],
      }
}

// The line names no wallet, so an amount may have as many decimals as any currency has.
const finest = currencies.toSorted((a, b) => b.decimals - a.decimals)[0]!.code

const readUnsigned = (typed: string, help: string) =>
  /^\d+(?:[.,]\d+)?$/.test(typed)
    ? parseAmount(typed, finest)
    : { ok: false as const, reason: help }
