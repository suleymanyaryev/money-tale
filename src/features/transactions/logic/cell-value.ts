import { debtCategory } from '@/shared/category/built-in-categories'
import type { PeriodOrNone } from '@/shared/date/period'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { MoneyDirection } from '@/shared/money/direction'
import { editableAmount, parseAmount, type ParsedAmount } from '@/shared/money/money'
import { parseRate, type ParsedRate } from '@/shared/money/rate'
import type { QuantityOrNone } from '@/shared/quantity/quantity'
import { categoryByName, untypedCategories } from './category-by-name'
import { readDay } from './days'
import { debtMoreText, readDebtMore } from './debt-more'
import type { Discount } from './discount-spread'
import { typedRateText, type RateList } from './list-rate'
import { readMarkerCell } from './marker-cell'
import { eventText, peopleText, shopText, tagsText } from './marker-text'
import {
  originalAmountText,
  originalAmountWord,
  readOriginalAmount,
  type OriginalAmount,
} from './original-amount'
import { readPercent } from './percent-off'
import { periodText, readPeriod } from './period'
import { readItem, type RowValues } from './pick-item'
import { isQuantityField, quantityFieldText, readQuantityField, typedUnit } from './quantity-cells'
import type { LastUsed } from './quick-line'
import { dayHelp, readRate, readWas, setOnReceipt, type Product } from './read-pieces'
import { readSignedAmount, editableSignedAmount } from './signed-amount'
import { takenText, type CreatableList, type ListName } from './suggestions'
import { sumAmount } from '@/shared/money/sum-amount'
import type { Transfer, TransferField } from './transfer-details'
import type { Wallet } from './wallet'

export const gridFields = [
  'item',
  'qty',
  'unit',
  'size',
  'per unit',
  'amount',
  'category',
  'wallet',
  'people',
  'tags',
  'event',
  'note',
  'more',
] as const
export type GridField = (typeof gridFields)[number]

/** They have no column in a narrow grid, where the More cell holds them. */
const foldedFields = new Set<GridField>(['event', 'note'])

export interface GridColumn {
  field: GridField
  col: number
  /** The Last column, which is no field, stands after it. */
  beforeLast: boolean
}

/** `col` stays the index in `gridFields`, so a selected cell keeps its field when the grid folds. */
export const shownColumns = (folded: boolean) =>
  gridFields
    .map((field, col): GridColumn => ({ field, col, beforeLast: field === 'per unit' }))
    .filter(({ field }) => !folded || !foldedFields.has(field))

/**
 * The grid's fields, and those of the More cell that the details pane edits on their own.
 * `shop name` is the shop on a receipt's slip, with no `shop:` as nothing else goes there.
 * `printed total` and `discount` are only on the slip. `quantity` is the number, unit and size in one.
 */
export type CellField =
  | GridField
  | 'quantity'
  | 'date'
  | 'shop'
  | 'before discount'
  | 'period'
  | 'original amount'
  | 'rate'
  | 'shop name'
  | 'printed total'
  | 'discount'

/** A yes or no, which the details pane switches and nobody types as a field. */
export type MarkField = 'refund' | 'finish'

/**
 * A row of the batch grid: a saved transaction, or an empty row that is not saved yet, whose unit may
 * wait for its quantity.
 */
export interface GridRow extends QuantityOrNone, PeriodOrNone, OriginalAmount {
  id: string
  saved: boolean
  date: string
  /** Missing until the row is saved. */
  createdAt?: string
  itemId: string | null
  /** Its item is `itemId`. */
  productId: string | null
  /** Minor units of the wallet's currency: signed when saved, unsigned or missing when not. */
  amount: number | null
  categoryId: string | null
  walletId: string
  personIds: string[]
  eventId: string | null
  shopId: string | null
  tagIds: string[]
  note: string
  toFinish: boolean
  /** Signed or not as the amount is, and so is the original amount. */
  priceBeforeDiscount: number | null
  /** Money back. Only a row with an expense category can be one. */
  refund: boolean
  /** The stored one. Until the row is saved, only one that was typed. */
  rate: number | null
  /** The row stands for all the rows of this transfer, and its other values are those of the out half. */
  transfer?: Transfer
  /** Only the header of a receipt has one. */
  printedTotal?: number | null
}

interface NamedLists {
  currency: CurrencyCode
  rates: RateList
  /** Reads a date typed without its year. */
  today: string
  /** The date of the add pane. The More cell shows `date:` only for a row on another day. */
  batchDate?: string
  /** The row is a line of a receipt, which sets the date and the shop. */
  onReceipt?: boolean
  /** The More cell holds the event and the note too, as the grid has no room for their columns. */
  folded?: boolean
  /** The row is a debt transaction or a transfer, which has no shop and no event. */
  noNamesInMore?: boolean
  items: { id: string; name: string }[]
  /** All of them, because a row may keep an archived one. A new choice is only an active one. */
  categories: { id: string; name: string; archived?: number }[]
  wallets: Wallet[]
  people: { id: string; name: string }[]
  events: { id: string; name: string }[]
  shops: { id: string; name: string }[]
  tags: { id: string; name: string }[]
  units: { id: string; name: string }[]
  products: Product[]
  /** What a picked item or product fills in. Missing on the slip, which has no item. */
  lastUsed?: LastUsed
}

/** What an edit ended with. */
export interface CellEnd {
  text: string
  /** The name at the end of the text is new, and is made in this list first. */
  create?: CreatableList
  /** The product just made, which the lists may not have yet. */
  product?: Product
}

/** What is stored for the field, as the fields of a change. */
export interface CellChange extends Partial<QuantityOrNone & PeriodOrNone & OriginalAmount> {
  itemId?: string | null
  productId?: string | null
  amount?: number
  /** From the sign of the amount, which only a debt transaction has. */
  direction?: MoneyDirection
  categoryId?: string | null
  walletId?: string
  personIds?: string[]
  tagIds?: string[]
  eventId?: string | null
  shopId?: string | null
  date?: string
  note?: string
  toFinish?: boolean
  priceBeforeDiscount?: number | null
  refund?: boolean
  /** None puts back the one of the rate list. */
  rate?: number | null
  printedTotal?: number | null
  /** Spread over the lines of the receipt, not stored. None when its field is emptied. */
  discount?: Discount | null
}

export type CellReading =
  /** `unitFilled` when the unit of the change comes from the item or product, and was not typed. */
  { ok: true; change: CellChange; unitFilled?: boolean } | { ok: false; reason: string }

const noValues: RowValues = {
  saved: true,
  itemId: null,
  productId: null,
  categoryId: null,
  quantity: null,
  unitId: null,
}

export function readCell(
  field: CellField,
  text: string,
  lists: NamedLists,
  row: RowValues = noValues,
): CellReading {
  const typed = text.trim()
  const named = (list: { id: string; name: string; archived?: number }[]) =>
    list.find(({ name, archived }) => !archived && name.toLowerCase() === typed.toLowerCase())

  if (isQuantityField(field)) {
    return readQuantityField(field, typed, lists, row)
  }
  switch (field) {
    case 'item': {
      return readItem(typed, lists, row)
    }
    case 'category': {
      const category = categoryByName(
        lists.categories.filter(({ archived }) => !archived),
        typed,
      )
      const refusal = category && untypedCategories[category.id]
      if (refusal) {
        return { ok: false, reason: refusal }
      }
      return !typed || category
        ? { ok: true, change: { categoryId: category?.id ?? null } }
        : {
            ok: false,
            reason: `No category “${typed}”. Categories are added on the Categories page.`,
          }
    }
    case 'wallet': {
      const wallet = named(lists.wallets)
      if (wallet) {
        return { ok: true, change: { walletId: wallet.id } }
      }
      return {
        ok: false,
        reason: typed ? `No wallet “${typed}”.` : 'A transaction needs a wallet.',
      }
    }
    case 'amount': {
      return readAmount(typed, lists.currency, row)
    }
    case 'shop name': {
      const shop = named(lists.shops)
      return !typed || shop
        ? { ok: true, change: { shopId: shop?.id ?? null } }
        : { ok: false, reason: `No shop “${typed}”. Pick one, or choose Create “${typed}”.` }
    }
    case 'people': {
      return readPeople(typed, lists, row)
    }
    case 'tags':
    case 'event':
    case 'shop': {
      return readMarkerField(field, typed, lists)
    }
    case 'date': {
      return readDate(typed, lists.today)
    }
    case 'before discount': {
      return readBeforeDiscount(typed, lists.currency)
    }
    case 'period': {
      return typed ? readTypedPeriod(typed) : { ok: true, change: noPeriod }
    }
    case 'original amount': {
      return readOriginalField(typed, lists.currency)
    }
    case 'rate': {
      return readTypedRate(typed)
    }
    case 'printed total': {
      return readPrintedTotal(typed, lists.currency)
    }
    case 'discount': {
      return readDiscount(typed, lists.currency)
    }
    case 'note': {
      return { ok: true, change: { note: typed } }
    }
    case 'more': {
      return readMore(typed, lists, row)
    }
  }
}

function readAmount(typed: string, currency: CurrencyCode, { categoryId }: RowValues): CellReading {
  if (!typed) {
    return { ok: false, reason: 'A saved amount cannot be cleared.' }
  }
  const read = categoryId === debtCategory.id ? readSignedAmount : sumAmount
  const amount = read(typed, currency)
  if (!amount.ok) {
    return amount
  }
  const { ok, minor, ...direction } = amount
  return minor > 0
    ? { ok, change: { amount: minor, ...direction } }
    : { ok: false, reason: 'Type an amount above zero.' }
}

const readBeforeDiscount = (typed: string, currency: CurrencyCode): CellReading =>
  typed
    ? beforeDiscountChange(parseAmount(typed, currency))
    : { ok: true, change: { priceBeforeDiscount: null } }

const beforeDiscountChange = (price: ParsedAmount): CellReading =>
  price.ok ? { ok: true, change: { priceBeforeDiscount: price.minor } } : price

const noPeriod = { periodStart: null, periodEnd: null }

function readTypedPeriod(typed: string): CellReading {
  const reading = readPeriod(typed)
  return reading.ok ? { ok: true, change: reading.period } : reading
}

const noOriginal = { originalAmount: null, originalCurrency: null }

const readOriginalField = (typed: string, walletCurrency: CurrencyCode): CellReading =>
  typed ? readOriginal(typed, walletCurrency) : { ok: true, change: noOriginal }

function readOriginal(typed: string, walletCurrency: CurrencyCode): CellReading {
  const original = readOriginalAmount(typed, walletCurrency)
  return original.ok
    ? {
        ok: true,
        change: { originalAmount: original.minor, originalCurrency: original.currency },
      }
    : original
}

const readTypedRate = (typed: string): CellReading =>
  typed ? rateChange(parseRate(typed)) : { ok: true, change: { rate: null } }

const rateChange = (read: ParsedRate): CellReading =>
  read.ok ? { ok: true, change: { rate: read.rate } } : read

function readPrintedTotal(typed: string, currency: CurrencyCode): CellReading {
  if (!typed) {
    return { ok: true, change: { printedTotal: null } }
  }
  const total = parseAmount(typed, currency)
  if (!total.ok) {
    return total
  }
  return total.minor > 0
    ? { ok: true, change: { printedTotal: total.minor } }
    : { ok: false, reason: 'Type an amount above zero.' }
}

function readDiscount(typed: string, currency: CurrencyCode): CellReading {
  if (!typed) {
    return { ok: true, change: { discount: null } }
  }
  const percent = readPercent(typed)
  if (percent) {
    return { ok: true, change: { discount: { percent } } }
  }
  if (!/^[\d\s.,-]+$/.test(typed)) {
    return { ok: false, reason: 'Type a percent, such as 10%, or the paid total.' }
  }
  const total = parseAmount(typed, currency)
  return total.ok ? { ok: true, change: { discount: { paidTotal: total.minor } } } : total
}

function readPeople(typed: string, lists: NamedLists, { categoryId }: RowValues): CellReading {
  const reading = readMarkerField('people', typed, lists)
  if (!reading.ok || categoryId !== debtCategory.id) {
    return reading
  }
  return reading.change.personIds?.length === 1
    ? reading
    : { ok: false, reason: 'A debt transaction has exactly one person.' }
}

function readMarkerField(field: CellField, typed: string, lists: NamedLists): CellReading {
  const marker = markerOfField[field]!
  const { ids, reason } = readMarkerCell(typed, marker, lists)
  return reason ? { ok: false, reason } : { ok: true, change: changeOf[marker](ids) }
}

/**
 * The words of the quick line that have no cell of their own. A missing one clears what it stands
 * for, but a missing date keeps the day and a missing `rate:` puts back the rate of the list. A
 * folded grid adds `^`.
 */
function readMoreWords(typed: string, lists: NamedLists): CellReading {
  const change: CellChange = {
    toFinish: false,
    priceBeforeDiscount: null,
    ...noPeriod,
    ...noOriginal,
    refund: false,
    rate: null,
  }
  const shopWords: string[] = []
  const eventWords: string[] = []
  const words = typed.split(/\s+/).filter(Boolean)
  for (const word of words) {
    if (word.startsWith('shop:')) {
      shopWords.push(word)
      continue
    }
    if (lists.folded && word.startsWith('^')) {
      eventWords.push(word)
      continue
    }
    const reading = readMoreWord(word, change, lists)
    if (!reading.ok) {
      return reading
    }
    Object.assign(change, reading.change)
  }
  const shop = readMarkerCell(shopWords.join(' '), 'shop', lists)
  const event = readMarkerCell(eventWords.join(' '), 'event', lists)
  const reason = shop.reason ?? event.reason
  if (reason) {
    return { ok: false, reason }
  }
  return {
    ok: true,
    change: {
      ...change,
      shopId: shop.ids[0] ?? null,
      ...(lists.folded && { eventId: event.ids[0] ?? null }),
    },
  }
}

/** The receipt sets the date and the shop, so neither goes here and a missing one clears nothing. */
function readMoreOnReceipt(typed: string, lists: NamedLists): CellReading {
  const reason = typed
    .split(/\s+/)
    .map((word) => setOnReceipt(word))
    .find(Boolean)
  if (reason) {
    return { ok: false, reason }
  }
  const reading = readMoreWords(typed, lists)
  return reading.ok ? { ok: true, change: { ...reading.change, shopId: undefined } } : reading
}

function readMore(typed: string, lists: NamedLists, { categoryId }: RowValues): CellReading {
  if (categoryId === debtCategory.id) {
    return readDebtMore(typed, lists)
  }
  const read = lists.onReceipt ? readMoreOnReceipt : readMoreWords
  if (!lists.folded) {
    return read(typed, lists)
  }
  // The note runs to the end, as in the quick line, so its words are not read.
  const [words] = typed.split(';', 1)
  const reading = read(words!, lists)
  const note = typed.slice(words!.length + 1).trim()
  return reading.ok ? { ok: true, change: { ...reading.change, note } } : reading
}

function onlyInMore({ onReceipt, folded }: NamedLists) {
  if (folded) {
    return onReceipt
      ? 'Only ^, ?, was:, period:, orig:, !refund, rate: and ; go in More.'
      : 'Only ^, ?, date:, shop:, was:, period:, orig:, !refund, rate: and ; go in More.'
  }
  return onReceipt
    ? 'Only ?, was:, period:, orig:, !refund and rate: go in More.'
    : 'Only ?, date:, shop:, was:, period:, orig:, !refund and rate: go in More.'
}

function readMoreDate(typed: string, today: string): CellReading {
  const date = readDay(typed, today)
  return date ? { ok: true, change: { date } } : { ok: false, reason: dayHelp }
}

/** A word of a kind that `earlier` already has is refused. */
function readMoreWord(word: string, earlier: CellChange, lists: NamedLists): CellReading {
  if (word === '?' && !earlier.toFinish) {
    return { ok: true, change: { toFinish: true } }
  }
  if (word.startsWith('date:') && earlier.date === undefined) {
    return readMoreDate(word.slice('date:'.length), lists.today)
  }
  if (word.startsWith('was:') && earlier.priceBeforeDiscount === null) {
    return beforeDiscountChange(readWas(word, lists.currency))
  }
  if (word.startsWith('period:') && earlier.periodStart === null) {
    return readTypedPeriod(word.slice('period:'.length))
  }
  if (word.startsWith('orig:') && earlier.originalAmount === null) {
    return readOriginal(word.slice('orig:'.length), lists.currency)
  }
  if (word === '!refund' && !earlier.refund) {
    return { ok: true, change: { refund: true } }
  }
  return word.startsWith('rate:') && earlier.rate === null
    ? rateChange(readRate(word, lists.currency, lists.rates.main))
    : { ok: false, reason: onlyInMore(lists) }
}

function readDate(typed: string, today: string): CellReading {
  const date = readDay(typed, today)
  if (date) {
    return { ok: true, change: { date } }
  }
  return {
    ok: false,
    reason: typed ? 'Type a real day, such as 12-18 or 2026-12-18.' : 'A transaction needs a date.',
  }
}

type Marker = 'person' | 'tag' | 'event' | 'shop'

const markerOfField: Partial<Record<CellField, Marker>> = {
  people: 'person',
  tags: 'tag',
  event: 'event',
  shop: 'shop',
}

const changeOf = {
  person: (ids: string[]): CellChange => ({ personIds: ids }),
  tag: (ids: string[]): CellChange => ({ tagIds: ids }),
  event: (ids: string[]): CellChange => ({ eventId: ids[0] ?? null }),
  shop: (ids: string[]): CellChange => ({ shopId: ids[0] ?? null }),
}

function markersOf(
  field: CellField,
  { onReceipt, folded, noNamesInMore }: Pick<NamedLists, 'onReceipt' | 'folded' | 'noNamesInMore'>,
): Marker[] {
  if (field === 'more') {
    if (noNamesInMore) {
      return []
    }
    return [...(onReceipt ? [] : ['shop' as const]), ...(folded ? ['event' as const] : [])]
  }
  const marker = markerOfField[field]
  return marker ? [marker] : []
}

/**
 * The name typed at the end of a cell, which the suggestions are for, and the whole cell text once
 * a name is taken for it. Only the cell's own marker is suggested. The More cell takes shops,
 * and events in a folded grid.
 */
export function typedName(
  field: CellField,
  text: string,
  lists: Omit<NamedLists, 'currency' | 'rates' | 'today' | 'categories' | 'wallets'>,
): { list: ListName; text: string; completed: (name: string) => string } | undefined {
  if (field === 'item' || field === 'category' || field === 'wallet') {
    return { list: field, text, completed: (name) => name }
  }
  if (field === 'shop name') {
    return { list: 'shop', text, completed: (name) => name }
  }
  if (isQuantityField(field)) {
    const typed = typedUnit(field, text, lists.units)
    return typed && { list: 'unit', ...typed }
  }
  // The name at the end is the same whichever marker is asked for.
  const { typing } = readMarkerCell(text, 'shop', lists)
  const marker = markersOf(field, lists).find((candidate) => candidate === typing?.list)
  if (!typing || !marker) {
    return undefined
  }
  return {
    list: marker,
    text: typing.text,
    completed: (name) => `${text.slice(0, typing.start)}${takenText(marker, name)}`,
  }
}

/** What the cell holds, and what editing it starts from. */
export function cellText(row: GridRow, field: CellField, lists: NamedLists) {
  if (isQuantityField(field)) {
    return quantityFieldText(field, row, lists.units, lists.currency)
  }
  switch (field) {
    case 'item': {
      const product = lists.products.find(({ id }) => id === row.productId)
      return (product ?? lists.items.find(({ id }) => id === row.itemId))?.name ?? ''
    }
    case 'amount': {
      if (row.amount === null) {
        return ''
      }
      return row.categoryId === debtCategory.id
        ? editableSignedAmount(row.amount, lists.currency)
        : editableAmount(Math.abs(row.amount), lists.currency)
    }
    case 'category': {
      return lists.categories.find(({ id }) => id === row.categoryId)?.name ?? ''
    }
    case 'wallet': {
      return lists.wallets.find(({ id }) => id === row.walletId)?.name ?? ''
    }
    case 'people': {
      return peopleText(row.personIds, lists.people)
    }
    case 'tags': {
      return tagsText(row.tagIds, lists.tags)
    }
    case 'event': {
      return eventText(row.eventId, lists.events)
    }
    case 'shop': {
      return shopText(row.shopId, lists.shops)
    }
    case 'shop name': {
      return lists.shops.find(({ id }) => id === row.shopId)?.name ?? ''
    }
    case 'date': {
      return row.date
    }
    case 'before discount': {
      return beforeDiscountText(row, lists.currency)
    }
    case 'period': {
      return periodText(row)
    }
    case 'original amount': {
      return originalAmountText(row)
    }
    case 'rate': {
      return row.rate === null ? '' : String(row.rate)
    }
    case 'printed total': {
      return row.printedTotal ? editableAmount(row.printedTotal, lists.currency) : ''
    }
    case 'discount': {
      return ''
    }
    case 'note': {
      return row.note
    }
    case 'more': {
      return row.categoryId === debtCategory.id ? debtMoreText(row, lists) : moreText(row, lists)
    }
  }
}

function moreText(row: GridRow, lists: NamedLists) {
  const date = lists.onReceipt || row.date === lists.batchDate ? '' : `date:${row.date}`
  const shop = lists.onReceipt ? '' : shopText(row.shopId, lists.shops)
  const price = beforeDiscountText(row, lists.currency)
  const period = periodText(row)
  const rate = typedRateText(row, lists.currency, lists.rates)
  const event = lists.folded ? eventText(row.eventId, lists.events) : ''
  const note = lists.folded && row.note && `; ${row.note}`
  return [
    event,
    date,
    shop,
    price && `was:${price}`,
    period && `period:${period}`,
    originalAmountWord(row),
    row.refund && '!refund',
    rate,
    row.toFinish ? '?' : '',
    note,
  ]
    .filter(Boolean)
    .join(' ')
}

const beforeDiscountText = ({ priceBeforeDiscount }: GridRow, currency: CurrencyCode) =>
  priceBeforeDiscount === null ? '' : editableAmount(Math.abs(priceBeforeDiscount), currency)

/** Where the grid and the details pane keep what a field refused. With no field it starts every key of the row. */
export const rejectionKey = (rowId: string, field: CellField | MarkField | TransferField | '') =>
  `${rowId}:${field}`
