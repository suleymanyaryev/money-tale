import { editableAmount, formatAmount } from '@/shared/money/money'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { ListedTransaction } from './day-cards'
import { dateOf } from './days'
import { peopleText, tagsText } from './marker-text'
import { oneWord } from './quick-line'

export const detailFields = [
  'item',
  'category',
  'amount',
  'wallet',
  'people',
  'tags',
  'date',
  'note',
  'finish',
] as const
export type DetailField = (typeof detailFields)[number]

export const signedAmount = (minor: number, currency: CurrencyCode) =>
  `${minor > 0 ? '+' : ''}${formatAmount(minor, currency)} ${currency}`

export const detailDate = (date: string) =>
  dateOf(date).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

interface StoredContext {
  currency: CurrencyCode
  /** Missing when the transaction has no category. */
  categoryKind: 'expense' | 'income' | undefined
  itemName: string | undefined
}

/** What is kept for the field, in words and never as an id. */
export function storedAs(
  field: DetailField,
  row: ListedTransaction,
  { currency, categoryKind, itemName }: StoredContext,
) {
  switch (field) {
    case 'item': {
      return itemName ? `item “${itemName}”` : 'none'
    }
    case 'category': {
      return categoryKind ? `${categoryKind} category` : 'none, counts as money out'
    }
    case 'amount': {
      return `${signedAmount(row.amount, currency)}, money ${row.amount > 0 ? 'in' : 'out'}`
    }
    case 'wallet': {
      return `${currency}, rate ${row.rate}`
    }
    case 'people': {
      return row.personIds.length > 0 ? `${row.personIds.length} linked` : 'none'
    }
    case 'tags': {
      return row.tagIds.length > 0 ? `${row.tagIds.length} linked` : 'none'
    }
    case 'date': {
      return row.date
    }
    case 'note': {
      return row.note ? `kept as typed, ${row.note.length} characters` : 'none'
    }
    case 'finish': {
      return `to finish: ${row.toFinish ? 'yes' : 'no'}`
    }
  }
}

interface Names {
  items: { id: string; name: string }[]
  categories: { id: string; name: string }[]
  wallets: { id: string; name: string; currency: CurrencyCode }[]
  people: { id: string; name: string }[]
  tags: { id: string; name: string }[]
}

/**
 * The transaction in the quick line's shorthand. The order keeps every name apart from the next:
 * an amount ends the item, and a marker ends a category or a wallet.
 */
export function asQuickLine(
  row: ListedTransaction,
  { items, categories, wallets, people, tags }: Names,
) {
  const wallet = wallets.find(({ id }) => id === row.walletId)!
  const category = categories.find(({ id }) => id === row.categoryId)
  return [
    items.find(({ id }) => id === row.itemId)?.name,
    editableAmount(Math.abs(row.amount), wallet.currency),
    category && `/${oneWord(category.name)}`,
    `$${oneWord(wallet.name)}`,
    peopleText(row.personIds, people),
    tagsText(row.tagIds, tags),
    // The whole date, because a short one reads as the latest such day, which may be another year.
    `date:${row.date}`,
    row.toFinish === 1 && '?',
    row.note && `; ${row.note}`,
  ]
    .filter(Boolean)
    .join(' ')
}
