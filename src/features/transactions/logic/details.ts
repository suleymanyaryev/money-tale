import { oneWord } from '@/shared/names/one-word'
import { editableAmount, formatAmount } from '@/shared/money/money'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { ListedTransaction } from './day-cards'
import { dateOf } from './days'
import { eventText, peopleText, shopText, tagsText } from './marker-text'

export const detailFields = [
  'item',
  'category',
  'amount',
  'before discount',
  'wallet',
  'people',
  'tags',
  'event',
  'shop',
  'date',
  'note',
  'finish',
  'receipt',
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
  /** Missing when the transaction has no event. */
  event: { startDate: string | null; endDate: string | null } | undefined
}

/** What is kept for the field, in words and never as an id. */
export function storedAs(
  field: DetailField,
  row: ListedTransaction,
  { currency, categoryKind, itemName, event }: StoredContext,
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
    case 'before discount': {
      return row.priceBeforeDiscount === null
        ? 'none'
        : signedAmount(row.priceBeforeDiscount, currency)
    }
    case 'wallet': {
      return `${currency}, rate ${row.rate}`
    }
    case 'people': {
      return linked(row.personIds.length)
    }
    case 'tags': {
      return linked(row.tagIds.length)
    }
    case 'event': {
      return eventDates(row.eventId, event)
    }
    case 'shop': {
      return linkedOne(row.shopId)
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
    case 'receipt': {
      return linkedOne(row.receiptId)
    }
  }
}

const linkedOne = (id: string | null) => (id ? 'linked' : 'none')
const linked = (count: number) => (count > 0 ? `${count} linked` : 'none')

function eventDates(eventId: string | null, event: StoredContext['event']) {
  if (!eventId) {
    return 'none'
  }
  if (event?.startDate && event.endDate) {
    return `${event.startDate} to ${event.endDate}`
  }
  if (event?.startDate) {
    return `from ${event.startDate}`
  }
  if (event?.endDate) {
    return `until ${event.endDate}`
  }
  return 'linked, no dates'
}

interface Names {
  items: { id: string; name: string }[]
  categories: { id: string; name: string }[]
  wallets: { id: string; name: string; currency: CurrencyCode }[]
  people: { id: string; name: string }[]
  tags: { id: string; name: string }[]
  events: { id: string; name: string }[]
  shops: { id: string; name: string }[]
}

/**
 * The transaction in the quick line's shorthand. The order keeps every name apart from the next:
 * an amount ends the item, and a marker ends a category or a wallet.
 */
export function asQuickLine(
  row: ListedTransaction,
  { items, categories, wallets, people, tags, events, shops }: Names,
) {
  const wallet = wallets.find(({ id }) => id === row.walletId)!
  const category = categories.find(({ id }) => id === row.categoryId)
  return [
    items.find(({ id }) => id === row.itemId)?.name,
    editableAmount(Math.abs(row.amount), wallet.currency),
    row.priceBeforeDiscount !== null &&
      `was:${editableAmount(Math.abs(row.priceBeforeDiscount), wallet.currency)}`,
    category && `/${oneWord(category.name)}`,
    `$${oneWord(wallet.name)}`,
    peopleText(row.personIds, people),
    tagsText(row.tagIds, tags),
    eventText(row.eventId, events),
    shopText(row.shopId, shops),
    // The whole date, because a short one reads as the latest such day, which may be another year.
    `date:${row.date}`,
    row.toFinish === 1 && '?',
    row.note && `; ${row.note}`,
  ]
    .filter(Boolean)
    .join(' ')
}
