import type { CurrencyCode } from '@/shared/money/currencies'
import type { CellChange, CellReading } from './cell-value'
import { readDay } from './days'
import { readOriginalAmount } from './original-amount'
import { dayHelp } from './read-pieces'

export const onlyInMore = (kinds: (string | false | undefined)[]) => {
  const all = kinds.filter(Boolean)
  return `Only ${all.slice(0, -1).join(', ')} and ${all.at(-1)} go in More.`
}

/** `earlier` is what the words before it gave, as a second word of a kind is refused. */
export function readMoreWords(
  words: string[],
  start: CellChange,
  readWord: (word: string, earlier: CellChange) => CellReading,
): CellReading {
  const change = { ...start }
  for (const word of words) {
    const reading = readWord(word, change)
    if (!reading.ok) {
      return reading
    }
    Object.assign(change, reading.change)
  }
  return { ok: true, change }
}

export function readOriginal(typed: string, walletCurrency: CurrencyCode): CellReading {
  const original = readOriginalAmount(typed, walletCurrency)
  return original.ok
    ? {
        ok: true,
        change: { originalAmount: original.minor, originalCurrency: original.currency },
      }
    : original
}

/** Nothing for a word of another kind, or for a second one. */
export function readOriginalOrDate(
  word: string,
  earlier: CellChange,
  { currency, today }: { currency: CurrencyCode; today: string },
): CellReading | undefined {
  if (word.startsWith('orig:') && !earlier.originalAmount) {
    return readOriginal(word.slice('orig:'.length), currency)
  }
  if (!word.startsWith('date:') || earlier.date) {
    return
  }
  const date = readDay(word.slice('date:'.length), today)
  return date ? { ok: true, change: { date } } : { ok: false, reason: dayHelp }
}
