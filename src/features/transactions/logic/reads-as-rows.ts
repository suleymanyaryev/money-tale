import type { CurrencyCode } from '@/shared/money/currencies'
import { dayHeading } from './days'
import { listRate, type RateList } from '@/shared/money/list-rate'
import { tagsText } from './marker-text'

export interface ReadsAsField {
  field: string
  value: string
  source: string
  muted?: boolean
  warn?: boolean
}

export const readsAsSources = { typed: 'typed', top: 'set at the top', receipt: 'receipt' }

export const tagsRow = (tagIds: string[], tags: { id: string; name: string }[]): ReadsAsField => ({
  field: 'Tags',
  value: tagsText(tagIds, tags) || '—',
  source: tagIds.length > 0 ? 'typed' : '',
  muted: tagIds.length === 0,
})

export const dateRow = (date: string, source: keyof typeof readsAsSources): ReadsAsField => ({
  field: 'Date',
  value: dayHeading(date),
  source: readsAsSources[source],
})

export const noteRow = (note: string | undefined): ReadsAsField => ({
  field: 'Note',
  value: note || '—',
  source: note ? 'typed' : '',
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
