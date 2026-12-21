import type { CurrencyCode } from '@/shared/money/currencies'

export interface Entry {
  id: string
  name: string
  uses: number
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
  entries.toSorted((a, b) => collator.compare(a.name, b.name))

export const mergeChoices = (entries: Entry[], chosenId: string) =>
  sortEntries(entries).filter(({ id }) => id !== chosenId)

/** As the quick line takes it: one word, with `_` for a space. */
export const typedName = (marker: string, name: string) => `${marker}${name.replaceAll(' ', '_')}`

export const dayText = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
