import { dayText } from '@/shared/date/calendar-date'
import type { CurrencyCode } from '@/shared/money/currencies'

export interface Entry {
  id: string
  name: string
  /** How many transactions use it. For a unit, how many times it is used. */
  uses: number
  /** How many of the uses are by products. Only a unit has it. */
  productUses?: number
  /** 1 when the header of a receipt uses it, also when no transaction does. No header has units. */
  inHeader?: number
  /** 1 for a measure, a unit that nothing can change. Only a unit has it. */
  builtIn?: number
  /** Only an event has dates, each null while not set. */
  startDate?: string | null
  endDate?: string | null
}

export interface LatestTransaction {
  id: string
  date: string
  /** Signed whole minor units of the wallet's currency. */
  amount: number
  currency: CurrencyCode
  /** The item, or the category when it has none. */
  label: string | null
}

// Turkmen puts Ç, Ä, Ž, Ň, Ö, Ş, Ü and Ý where its alphabet does. Russian sorts as it should in it too.
const collator = new Intl.Collator('tk', { sensitivity: 'accent' })

export const sortEntries = (entries: Entry[]) =>
  entries.toSorted(
    (a, b) => (b.builtIn ?? 0) - (a.builtIn ?? 0) || collator.compare(a.name, b.name),
  )

export const mergeChoices = (entries: Entry[], chosenId: string) =>
  sortEntries(entries).filter(({ id, builtIn }) => id !== chosenId && !builtIn)

/** Such as "an event". "Unit" sounds as if it starts with a consonant, so u is left out. */
export const withArticle = (noun: string) => `${/^[aeio]/.test(noun) ? 'an' : 'a'} ${noun}`

/** Undefined when the entry can be deleted. */
export function whyNotDelete({ uses, productUses = 0, inHeader }: Entry) {
  if (uses > productUses) {
    return 'Cannot be deleted while it has transactions.'
  }
  if (productUses > 0) {
    return 'Cannot be deleted while a product uses it.'
  }
  return inHeader ? 'Cannot be deleted while it is in the header of a receipt.' : undefined
}

const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86_400_000

/** Where a date falls in the year of `today`, from 0 to 100. A date of another year is at an edge. */
const shareOfYear = (date: string, today: string) => {
  const year = Number(today.slice(0, 4))
  const first = dayNumber(`${year}-01-01`)
  const days = dayNumber(`${year + 1}-01-01`) - first
  return Math.min(100, Math.max(0, ((dayNumber(date) - first) / days) * 100))
}

/** Undefined for an event with no dates. With no end the bar runs on to today. */
export function eventTimeline(
  { startDate, endDate }: { startDate: string | null; endDate: string | null },
  today: string,
) {
  if (!startDate && !endDate) {
    return undefined
  }
  const from = startDate ? shareOfYear(startDate, today) : 0
  return {
    text: `${startDate ? dayText(startDate) : 'no start'} → ${endDate ? dayText(endDate) : 'goes on'}`,
    from,
    // A start after today has not run yet, so with no end the bar is only its start.
    to: Math.max(from, shareOfYear(endDate ?? today, today)),
    today: shareOfYear(today, today),
  }
}
