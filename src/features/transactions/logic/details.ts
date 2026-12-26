import type { TypedCategory } from './category-by-name'
import { debtCategory } from '@/shared/category/built-in-categories'
import { oneWord } from '@/shared/names/one-word'
import { editableAmount, formatAmount, impliedRate } from '@/shared/money/money'
import type { CurrencyCode } from '@/shared/money/currencies'
import { pricePerUnit } from '@/shared/quantity/quantity'
import type { MarkField } from './cell-value'
import type { ListedTransaction } from './day-cards'
import { dateOf } from './days'
import { eventText, peopleText, shopText, tagsText } from './marker-text'
import { originalAmountWord } from './original-amount'
import { periodText } from './period'
import { quantityText } from './quantity-text'
import { rateWord } from './read-pieces'
import { editableSignedAmount } from './signed-amount'
import { isDebt } from './is-debt'

export const detailFields = [
  'item',
  'product',
  'category',
  'amount',
  'quantity',
  'price per unit',
  'last price',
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

const shownOnlyFields = [
  'product',
  'price per unit',
  'last price',
  'implied rate',
  'receipt',
] as const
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

interface Names {
  items: { id: string; name: string }[]
  products: { id: string; name: string }[]
  categories: TypedCategory[]
  wallets: { id: string; name: string; currency: CurrencyCode }[]
  people: { id: string; name: string }[]
  tags: { id: string; name: string }[]
  events: { id: string; name: string }[]
  shops: { id: string; name: string }[]
  units: { id: string; name: string }[]
}

/**
 * The transaction in the quick line's shorthand. The order keeps every name apart from the next:
 * a quantity or an amount ends the item, and a marker ends a category or a wallet.
 */
export function asQuickLine(
  row: ListedTransaction,
  { items, products, categories, wallets, people, tags, events, shops, units }: Names,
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
    row.rateTyped === 1 && rateWord(row.rate),
    category && `/${oneWord(category.path ?? category.name)}`,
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
