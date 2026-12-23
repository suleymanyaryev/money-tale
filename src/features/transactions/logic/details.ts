import { debtCategory } from '@/shared/category/built-in-categories'
import { oneWord } from '@/shared/names/one-word'
import { editableAmount, formatAmount, impliedRate } from '@/shared/money/money'
import type { CurrencyCode } from '@/shared/money/currencies'
import { pricePerUnit } from '@/shared/quantity/quantity'
import { signedAmount } from '@/shared/money/amount-text'
import type { MarkField } from './cell-value'
import type { ListedTransaction } from './day-cards'
import { dateOf } from './days'
import { typedRateText, type RateList } from './list-rate'
import { eventText, peopleText, shopText, tagsText } from './marker-text'
import { originalAmountWord } from './original-amount'
import { periodText } from './period'
import { quantityText } from './quantity-text'
import { editableSignedAmount } from './signed-amount'
import { isDebt } from './is-debt'

export const detailFields = [
  'item',
  'product',
  'category',
  'amount',
  'quantity',
  'price per unit',
  'before discount',
  'period',
  'original amount',
  'implied rate',
  'refund',
  'rate',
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

export const debtDetailFields = [
  'people',
  'amount',
  'wallet',
  'date',
  'original amount',
  'tags',
  'note',
] satisfies DetailField[]

const shownOnlyFields = ['product', 'price per unit', 'implied rate', 'receipt'] as const
export type ShownOnlyField = (typeof shownOnlyFields)[number]

export const isShownOnly = (field: string): field is ShownOnlyField =>
  shownOnlyFields.some((shownOnly) => shownOnly === field)

export const isMark = (field: string): field is MarkField =>
  field === 'refund' || field === 'finish'

export function markText(field: MarkField, row: ListedTransaction) {
  const isOn = field === 'refund' ? row.refund : row.toFinish
  return isOn ? 'yes' : 'no'
}

/** Empty with no quantity. */
export function pricePerUnitText(
  { amount, quantity, unitId }: ListedTransaction,
  units: { id: string; name: string }[],
  currency: CurrencyCode,
) {
  if (quantity === null) {
    return ''
  }
  const price = `${formatAmount(pricePerUnit(Math.abs(amount), quantity), currency)} ${currency}`
  const unit = units.find(({ id }) => id === unitId)?.name
  return unit ? `${price} per ${unit}` : price
}

/** Empty with no original amount. */
export function impliedRateText(
  { amount, originalAmount, originalCurrency }: ListedTransaction,
  currency: CurrencyCode,
) {
  if (originalAmount === null || originalCurrency === null) {
    return ''
  }
  const rate = impliedRate(amount, currency, originalAmount, originalCurrency)
  return `1 ${originalCurrency} = ${rate} ${currency}`
}

export const detailDate = (date: string) =>
  dateOf(date).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

interface StoredContext {
  currency: CurrencyCode
  mainCurrency: CurrencyCode
  /** Missing when the transaction has no category, null for the built-in Transfer, Debt and Correction. */
  categoryKind: 'expense' | 'income' | null | undefined
  itemName: string | undefined
  productName: string | undefined
  /** Missing when the transaction has no event. */
  event: { startDate: string | null; endDate: string | null } | undefined
}

/** What is kept for the field, in words and never as an id. */
export function storedAs(
  field: DetailField,
  row: ListedTransaction,
  { currency, mainCurrency, categoryKind, itemName, productName, event }: StoredContext,
) {
  switch (field) {
    case 'item': {
      return namedOne('item', itemName)
    }
    case 'product': {
      return namedOne('product', productName)
    }
    case 'category': {
      if (categoryKind === null) {
        return 'built in, neither expense nor income'
      }
      return categoryKind ? `${categoryKind} category` : 'none, counts as money out'
    }
    case 'amount': {
      return `${signedAmount(row.amount, currency)}, money ${row.amount > 0 ? 'in' : 'out'}`
    }
    case 'quantity': {
      return row.quantity === null ? 'none' : `${row.quantity} thousandths`
    }
    case 'price per unit':
    case 'implied rate': {
      return 'worked out, not kept'
    }
    case 'before discount': {
      return row.priceBeforeDiscount === null
        ? 'none'
        : signedAmount(row.priceBeforeDiscount, currency)
    }
    case 'period': {
      return monthsStored(row)
    }
    case 'original amount': {
      return signedOriginal(row)
    }
    case 'refund': {
      return refundStored(row)
    }
    case 'rate': {
      return `1 ${currency} = ${row.rate} ${mainCurrency}`
    }
    case 'wallet': {
      return currency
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

function monthsStored({ periodStart, periodEnd }: ListedTransaction) {
  if (periodStart === null) {
    return 'none'
  }
  return periodStart === periodEnd
    ? `one month, ${periodStart}`
    : `from ${periodStart} to ${periodEnd}`
}

const signedOriginal = ({ originalAmount, originalCurrency }: ListedTransaction) =>
  originalAmount === null || originalCurrency === null
    ? 'none'
    : signedAmount(originalAmount, originalCurrency)
const namedOne = (noun: string, name: string | undefined) => (name ? `${noun} “${name}”` : 'none')
const refundStored = ({ refund }: ListedTransaction) =>
  refund ? 'money in, expense category' : 'none'
const linkedOne = (id: string | null) => (id ? 'linked' : 'none')
export const linked = (count: number) => (count > 0 ? `${count} linked` : 'none')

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
  products: { id: string; name: string }[]
  categories: { id: string; name: string }[]
  wallets: { id: string; name: string; currency: CurrencyCode }[]
  people: { id: string; name: string }[]
  tags: { id: string; name: string }[]
  events: { id: string; name: string }[]
  shops: { id: string; name: string }[]
  units: { id: string; name: string }[]
  rates: RateList
}

/**
 * The transaction in the quick line's shorthand. The order keeps every name apart from the next:
 * a quantity or an amount ends the item, and a marker ends a category or a wallet.
 */
export function asQuickLine(
  row: ListedTransaction,
  { items, products, categories, wallets, people, tags, events, shops, units, rates }: Names,
) {
  const wallet = wallets.find(({ id }) => id === row.walletId)!
  // The whole date, because a short one reads as the latest such day, which may be another year.
  const date = `date:${row.date}`
  const note = row.note && `; ${row.note}`
  if (isDebt(row)) {
    return [
      `/${debtCategory.name}`,
      peopleText(row.personIds, people),
      editableSignedAmount(row.amount, wallet.currency),
      `$${oneWord(wallet.name)}`,
      originalAmountWord(row),
      tagsText(row.tagIds, tags),
      date,
      note,
    ]
      .filter(Boolean)
      .join(' ')
  }
  const category = categories.find(({ id }) => id === row.categoryId)
  const product = products.find(({ id }) => id === row.productId)
  return [
    product?.name ?? items.find(({ id }) => id === row.itemId)?.name,
    row.quantity !== null && `x${quantityText(row, units)}`,
    editableAmount(Math.abs(row.amount), wallet.currency),
    row.priceBeforeDiscount !== null &&
      `was:${editableAmount(Math.abs(row.priceBeforeDiscount), wallet.currency)}`,
    row.periodStart !== null && `period:${periodText(row)}`,
    originalAmountWord(row),
    row.refund === 1 && '!refund',
    typedRateText(row, wallet.currency, rates),
    category && `/${oneWord(category.name)}`,
    `$${oneWord(wallet.name)}`,
    peopleText(row.personIds, people),
    tagsText(row.tagIds, tags),
    eventText(row.eventId, events),
    shopText(row.shopId, shops),
    date,
    row.toFinish === 1 && '?',
    note,
  ]
    .filter(Boolean)
    .join(' ')
}
