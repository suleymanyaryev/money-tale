import type { CurrencyCode } from '@/shared/money/currencies'
import type { NewName } from '@/shared/names/new-name'
import { dayHeading } from '@/shared/date/calendar-date'
import { listRate, type RateList } from '@/shared/money/list-rate'
import type { Named } from '@/shared/names/named'
import { tagsText } from './marker-text'
import { shownOriginalAmount, type OriginalAmount } from './original-amount'

export interface ReadsAsField {
  field: string
  value: string
  /** The tooltip, which says where the value is from. */
  source: string
  /** Its colour. What is worked out only from typed values counts as typed. */
  origin?: 'typed' | 'filled' | 'new'
  /** The list whose names the cell holds, so that a new one marks it. */
  list?: NewName['list']
  muted?: boolean
  warn?: boolean
}

export const readsAsSources = { typed: 'typed', top: 'set at the top', receipt: 'receipt' }

export const originOf = (
  source: keyof typeof readsAsSources | 'item' | 'product' | 'no category' | undefined,
): ReadsAsField['origin'] => source && (source === 'typed' ? 'typed' : 'filled')

/** A row that holds a new name says so. One that has something else to say keeps it. */
export function markNewRows(rows: ReadsAsField[], newNames: NewName[]): ReadsAsField[] {
  const lists = new Set(newNames.map(({ list }) => list))
  return rows.map((row) =>
    row.list && lists.has(row.list) && row.source === 'typed'
      ? { ...row, source: 'new', origin: 'new' }
      : row,
  )
}

export const tagsRow = (tagIds: string[], tags: Named[]): ReadsAsField => ({
  field: 'Tags',
  value: tagsText(tagIds, tags) || '—',
  source: tagIds.length > 0 ? 'typed' : '',
  origin: tagIds.length > 0 ? 'typed' : undefined,
  list: 'tag',
  muted: tagIds.length === 0,
})

export const dateRow = (date: string, source: keyof typeof readsAsSources): ReadsAsField => ({
  field: 'Date',
  value: dayHeading(date),
  source: readsAsSources[source],
  origin: originOf(source),
})

export const originalAmountRow = (original: OriginalAmount): ReadsAsField => ({
  field: 'Original amount',
  value: shownOriginalAmount(original),
  source: 'typed',
  origin: 'typed',
})

export const noteRow = (note: string | undefined): ReadsAsField => ({
  field: 'Note',
  value: note || '—',
  source: note ? 'typed' : '',
  origin: note ? 'typed' : undefined,
  muted: !note,
})

export const missingRateRows = (
  currencies: (CurrencyCode | '' | undefined)[],
  date: string,
  rates: RateList,
): ReadsAsField[] =>
  [...new Set(currencies)]
    .filter((of) => of && listRate(rates, of, date) === undefined)
    .map((of) => ({ field: `${of} rate`, value: 'none for this day', source: '', warn: true }))
