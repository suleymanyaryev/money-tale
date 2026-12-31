import type { TypedCategory } from './category-by-name'
import type { PeriodOrNone } from '@/shared/date/period'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { MoneyDirection } from '@/shared/money/direction'
import type { NewName } from '@/shared/names/new-name'
import { editableAmount, parseAmount, type ParsedAmount } from '@/shared/money/money'
import { parseRate, type ParsedRate } from '@/shared/money/rate'
import type { QuantityOrNone } from '@/shared/quantity/quantity'
import { readDay } from './days'
import { debtMoreText, readDebtMore } from './debt-more'
import type { Discount } from './discount-spread'
import type { RateList } from '@/shared/money/list-rate'
import type { Folded } from './folded'
import { readMarkerCell, takeMarked } from './marker-cell'
import { onlyInMore, readMoreWords, readOriginal, readOriginalOrDate } from './more-words'
import { eventText, peopleText, shopText, tagsText } from './marker-text'
import { originalAmountText, originalAmountWord, type OriginalAmount } from './original-amount'
import { readPercent } from './percent-off'
import { periodText, readPeriod } from './period'
import { readItem, type RowValues } from './pick-item'
import { isQuantityField, quantityFieldText, readQuantityField, typedUnit } from './quantity-cells'
import type { LastUsed } from './filled-by-name'
import { rateWord, readRate, readWas, setOnReceipt, type Product } from './read-pieces'
import { readSignedAmount, editableSignedAmount } from './signed-amount'
import { takenText, type ListName } from './suggestions'
import { byName, newName, newNameRefusal, newNamesField, typedCategoryOrWallet } from './typed-name'
import { sumAmount } from '@/shared/money/sum-amount'
import type { Named } from '@/shared/names/named'
import type { Transfer, TransferField } from './transfer-details'
import type { Wallet } from './wallet'
import { readWalletWord, walletWord } from './wallet-word'
import { isDebt } from './is-debt'

export const gridFields = [
  'item',
  'qty',
  'unit',
  'size',
  'amount',
  'category',
  'people',
  'tags',
  'event',
  'note',
  'more',
] as const
export type GridField = (typeof gridFields)[number]

export interface GridColumn {
  field: GridField
  col: number
}

/** `col` stays the index in `gridFields`, so a selected cell keeps its field when the grid folds. */
export const shownColumns = (folded: Folded) =>
  gridFields
    .map((field, col): GridColumn => ({ field, col }))
    .filter(({ field }) => !folded.includes(field))

/**
 * The grid's fields, and those of the Qty and the More cell that the details pane edits on their own.
 * `shop name` is the shop on a receipt's slip, with no `shop:` as nothing else goes there.
 * `printed total` and `discount` are only on the slip. `quantity` is the number, unit and size in one.
 */
export type CellField =
  | GridField
  | 'quantity'
  | 'wallet'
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
 * A row of the grid: a saved transaction, or an empty row that is not saved yet, whose unit may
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
  /** Only a typed rate is written as `rate:`. */
  rateTyped: boolean
  /** The row stands for all the rows of this transfer, and its other values are those of the out half. */
  transfer?: Transfer
  /** Only the header of a receipt has one. */
  printedTotal?: number | null
  /** A row or the header of a proposal, which changes only in its store until it is accepted. */
  proposed?: boolean
  /** Names that a scan proposed, which are made when it is accepted. Until then their ids stand in the fields above. */
  newNames?: NewName[]
  /** Why a proposed row needs a look, each a sentence. */
  reasons?: string[]
}

/** What decides which words a row has in its More cell. */
export interface ShownInMore {
  /** The date of the add pane. The More cell shows `date:` only for a row on another day. */
  enteredDate?: string
  /**
   * The one at the top, or of the open receipt. The More cell shows `$name` only for a row in
   * another. With none, a wallet is neither shown nor missing.
   */
  walletInUseId?: string
  /** None where every field has its own place, as in the details pane. */
  folded?: Folded
}

interface NamedLists extends ShownInMore {
  currency: CurrencyCode
  rates: RateList
  /** Reads a date typed without its year. */
  today: string
  /** The row is a line of a receipt, which sets the date and the shop. */
  onReceipt?: boolean
  /** The row is a debt transaction or a transfer, which has no shop and no event. */
  noShopOrEvent?: boolean
  items: Named[]
  /** All of them, because a row may keep an archived one. A new choice is only an active one. */
  categories: (TypedCategory & { archived?: number })[]
  wallets: Wallet[]
  people: Named[]
  events: Named[]
  shops: Named[]
  tags: Named[]
  units: Named[]
  products: Product[]
  /** What a picked item or product fills in. Missing on the slip, which has no item. */
  lastUsed?: LastUsed
}

/** What an edit ended with. */
export interface CellEnd {
  text: string
  /**
   * "Create …" was taken for a unit, which is made first, or for a product that was then not
   * finished. Any other name is made with the change, from the text alone.
   */
  create?: 'unit' | 'product'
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
  /** Made with the change. Until then their ids stand in the fields above. */
  newNames?: NewName[]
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

  if (isQuantityField(field)) {
    return readQuantityField(field, typed, lists, row)
  }
  switch (field) {
    case 'item': {
      return readItem(typed, lists, row)
    }
    case 'category': {
      return readCategory(typed, lists.categories)
    }
    case 'wallet': {
      return readWallet(typed, lists.wallets)
    }
    case 'amount': {
      return readAmount(typed, lists.currency, row)
    }
    case 'shop name': {
      return readShopName(typed, lists.shops)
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

function readCategory(typed: string, categories: NamedLists['categories']): CellReading {
  if (!typed) {
    return { ok: true, change: { categoryId: null } }
  }
  const active = categories.filter(({ archived }) => !archived)
  const { id, reason } = typedCategoryOrWallet('category', active, typed, typed)
  return id === undefined ? { ok: false, reason } : { ok: true, change: { categoryId: id } }
}

function readWallet(typed: string, wallets: Wallet[]): CellReading {
  if (!typed) {
    return { ok: false, reason: 'a transaction needs a wallet' }
  }
  const active = wallets.filter(({ archived }) => !archived)
  const { id, reason } = typedCategoryOrWallet('wallet', active, typed, typed)
  return id === undefined ? { ok: false, reason } : { ok: true, change: { walletId: id } }
}

function readShopName(typed: string, shops: NamedLists['shops']): CellReading {
  if (!typed) {
    return { ok: true, change: { shopId: null } }
  }
  const shop = byName(shops, typed)
  if (shop) {
    return { ok: true, change: { shopId: shop.id } }
  }
  const refusal = newNameRefusal('shop', typed)
  if (refusal) {
    return { ok: false, reason: refusal }
  }
  const made = newName('shop', typed)
  return { ok: true, change: { shopId: made.id, newNames: [made] } }
}

export const noAmountReason = 'a row needs an amount'

function readAmount(typed: string, currency: CurrencyCode, row: RowValues): CellReading {
  if (!typed) {
    const reason = row.saved ? 'a saved amount cannot be cleared' : noAmountReason
    return { ok: false, reason }
  }
  const read = isDebt(row) ? readSignedAmount : sumAmount
  const amount = read(typed, currency)
  if (!amount.ok) {
    return amount
  }
  const { ok, minor, ...direction } = amount
  return minor > 0
    ? { ok, change: { amount: minor, ...direction } }
    : { ok: false, reason: 'must be above zero' }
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
    : { ok: false, reason: 'must be above zero' }
}

function readDiscount(typed: string, currency: CurrencyCode): CellReading {
  if (!typed) {
    return { ok: true, change: { discount: null } }
  }
  const percent = readPercent(typed)
  if (percent) {
    return { ok: true, change: { discount: { percent } } }
  }
  if (!/^[\d\s.,\-−]+$/.test(typed)) {
    return { ok: false, reason: 'not a percent or a paid total, such as 10%' }
  }
  const total = parseAmount(typed, currency)
  return total.ok ? { ok: true, change: { discount: { paidTotal: total.minor } } } : total
}

function readPeople(typed: string, lists: NamedLists, row: RowValues): CellReading {
  const reading = readMarkerField('people', typed, lists)
  if (!reading.ok || !isDebt(row)) {
    return reading
  }
  return reading.change.personIds?.length === 1
    ? reading
    : { ok: false, reason: 'a debt transaction has exactly one person' }
}

function readMarkerField(field: CellField, typed: string, lists: NamedLists): CellReading {
  const marker = markerOfField[field]!
  const { ids, newNames, reason } = readMarkerCell(typed, marker, lists)
  return reason
    ? { ok: false, reason }
    : { ok: true, change: { ...changeOf[marker](ids), ...newNamesField(newNames) } }
}

/**
 * The words of the quick line that have no cell of their own. A missing one clears what it stands
 * for, but a missing date keeps the day, a missing `rate:` clears only a typed rate, and a missing
 * `?` stays on a saved row with no category.
 */
function readOrdinaryMore(typed: string, lists: NamedLists, row: RowValues): CellReading {
  const cleared: CellChange = {
    // Such a row is always to finish, and a new one may not have shown `?` when its text was typed.
    ...(!(row.saved && row.categoryId === null) && { toFinish: false }),
    priceBeforeDiscount: null,
    ...noPeriod,
    ...noOriginal,
    refund: false,
    // A saved rate from the list stays as it is, also once the list was corrected.
    ...(!(row.saved && row.rateTyped === false) && { rate: null }),
  }
  const shop = takeMarked(typed, 'shop', lists)
  const reading = readMoreWords(shop.rest.split(' ').filter(Boolean), cleared, (word, earlier) =>
    readMoreWord(word, earlier, lists),
  )
  if (!reading.ok) {
    return reading
  }
  if (shop.reason) {
    return { ok: false, reason: shop.reason }
  }
  return {
    ok: true,
    change: {
      ...reading.change,
      shopId: shop.ids[0] ?? null,
      ...newNamesField(shop.newNames),
    },
  }
}

/** The receipt sets the date and the shop, so neither goes here and a missing one clears nothing. */
function readMoreOnReceipt(typed: string, lists: NamedLists, row: RowValues): CellReading {
  const reason = typed
    .split(/\s+/)
    .map((word) => setOnReceipt(word))
    .find(Boolean)
  if (reason) {
    return { ok: false, reason }
  }
  const reading = readOrdinaryMore(typed, lists, row)
  return reading.ok ? { ok: true, change: { ...reading.change, shopId: undefined } } : reading
}

function readerOfMore(row: RowValues, { onReceipt }: NamedLists) {
  if (isDebt(row)) {
    return readDebtMore
  }
  return onReceipt ? readMoreOnReceipt : readOrdinaryMore
}

function takeFoldedNames(typed: string, lists: NamedLists, row: RowValues) {
  const held = isDebt(row) ? (['tags'] as const) : (['people', 'tags', 'event'] as const)
  const kinds = held.filter((kind) => lists.folded?.includes(kind))
  const change: CellChange = {}
  const newNames: NewName[] = []
  let rest = typed
  for (const field of kinds) {
    const marker = markerOfField[field]!
    const taken = takeMarked(rest, marker, lists)
    if (taken.reason) {
      return { reason: taken.reason }
    }
    Object.assign(change, changeOf[marker](taken.ids))
    newNames.push(...taken.newNames)
    rest = taken.rest
  }
  return { change, newNames, rest }
}

function readMore(typed: string, lists: NamedLists, row: RowValues): CellReading {
  const holdsNote = lists.folded?.includes('note')
  // The note runs to the end, as in the quick line, so its words are not read.
  const words = holdsNote ? typed.split(';', 1)[0]! : typed
  const wallet = readWalletWord(words, lists, row)
  if (!wallet.ok) {
    return wallet
  }
  const names = takeFoldedNames(wallet.rest, lists, row)
  if (names.reason !== undefined) {
    return { ok: false, reason: names.reason }
  }
  const read = readerOfMore(row, lists)
  const reading = read(names.rest, { ...lists, currency: wallet.currency }, row)
  if (!reading.ok) {
    return reading
  }
  return {
    ok: true,
    change: {
      ...wallet.change,
      ...reading.change,
      ...names.change,
      ...newNamesField([...(reading.change.newNames ?? []), ...names.newNames]),
      ...(holdsNote && { note: typed.slice(words.length + 1).trim() }),
    },
  }
}

const kindsInMore = ({ onReceipt, folded }: NamedLists) => [
  '$',
  folded?.includes('people') && '@',
  folded?.includes('tags') && '#',
  folded?.includes('event') && '^',
  '?',
  ...(onReceipt ? [] : ['date:', 'shop:']),
  'was:',
  'period:',
  'orig:',
  '!refund',
  'rate:',
  folded?.includes('note') && ';',
]

/** A word of a kind that `earlier` already has is refused. */
function readMoreWord(word: string, earlier: CellChange, lists: NamedLists): CellReading {
  if (word === '?' && !earlier.toFinish) {
    return { ok: true, change: { toFinish: true } }
  }
  if (word.startsWith('was:') && earlier.priceBeforeDiscount === null) {
    return beforeDiscountChange(readWas(word, lists.currency))
  }
  if (word.startsWith('period:') && earlier.periodStart === null) {
    return readTypedPeriod(word.slice('period:'.length))
  }
  if (word === '!refund' && !earlier.refund) {
    return { ok: true, change: { refund: true } }
  }
  if (word.startsWith('rate:') && !earlier.rate) {
    return rateChange(readRate(word, lists.currency, lists.rates.main))
  }
  return (
    readOriginalOrDate(word, earlier, lists) ?? {
      ok: false,
      reason: onlyInMore(kindsInMore(lists)),
    }
  )
}

function readDate(typed: string, today: string): CellReading {
  const date = readDay(typed, today)
  if (date) {
    return { ok: true, change: { date } }
  }
  return {
    ok: false,
    reason: typed ? 'not a day, such as 12-18' : 'a transaction needs a date',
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
  {
    onReceipt,
    folded = [],
    noShopOrEvent,
  }: Pick<NamedLists, 'onReceipt' | 'folded' | 'noShopOrEvent'>,
): (Marker | 'wallet')[] {
  if (field === 'more') {
    const markers = folded
      .flatMap((column) => markerOfField[column] ?? [])
      .filter((marker) => !(noShopOrEvent && marker === 'event'))
    return ['wallet', ...(onReceipt || noShopOrEvent ? [] : ['shop' as const]), ...markers]
  }
  const marker = markerOfField[field]
  return marker ? [marker] : []
}

/**
 * The name typed at the end of a cell, which the suggestions are for, and the whole cell text once
 * a name is taken for it. Only the cell's own marker is suggested. The More cell takes a
 * wallet, shops, and what is folded into it.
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

/**
 * More is read whole, so a word that is missing clears its value. The screen may not show the last
 * keep of the row yet, and what the text was shown without was not typed away.
 */
export function typedInMore(
  change: CellChange,
  shown: GridRow,
  current: GridRow,
  lists: NamedLists,
) {
  const shownText = cellText(shown, 'more', lists)
  if (shownText === cellText(current, 'more', lists)) {
    return change
  }
  const before = readCell('more', shownText, lists, shown)
  if (!before.ok) {
    return change
  }
  const shownValues = new Map<string, unknown>(Object.entries(before.change))
  return Object.fromEntries(
    Object.entries(change).filter(
      // The ids of people and tags are lists.
      ([key, value]) => JSON.stringify(value) !== JSON.stringify(shownValues.get(key)),
    ),
  ) as CellChange
}

/** Of an item or a shop that a scan proposed. */
const waitingName = ({ newNames }: Pick<GridRow, 'newNames'>, wantedId: string | null) =>
  newNames?.find(({ id }) => id === wantedId)?.name

/** The same, unless the list has the name by now. */
export function nameToCreate(row: GridRow, wantedId: string | null, list: Named[]) {
  const name = waitingName(row, wantedId)
  return name === undefined || byName(list, name) ? undefined : name
}

/** What the cell holds, and what editing it starts from. */
export function cellText(row: GridRow, field: CellField, lists: NamedLists) {
  if (isQuantityField(field)) {
    return quantityFieldText(field, row, lists.units)
  }
  switch (field) {
    case 'item': {
      const product = lists.products.find(({ id }) => id === row.productId)
      const item = lists.items.find(({ id }) => id === row.itemId)
      return (product ?? item)?.name ?? waitingName(row, row.itemId) ?? ''
    }
    case 'amount': {
      if (row.amount === null) {
        return ''
      }
      return isDebt(row)
        ? editableSignedAmount(row.amount, lists.currency)
        : editableAmount(Math.abs(row.amount), lists.currency)
    }
    case 'category': {
      const category = lists.categories.find(({ id }) => id === row.categoryId)
      return category?.path ?? category?.name ?? ''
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
      const shop = lists.shops.find(({ id }) => id === row.shopId)
      return shop?.name ?? waitingName(row, row.shopId) ?? ''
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
      return isDebt(row) ? debtMoreText(row, lists) : moreText(row, lists)
    }
  }
}

function moreText(row: GridRow, lists: NamedLists) {
  const wallet = walletWord(row.walletId, lists)
  const date = lists.onReceipt || row.date === lists.enteredDate ? '' : `date:${row.date}`
  const shop = lists.onReceipt ? '' : shopText(row.shopId, lists.shops)
  const price = beforeDiscountText(row, lists.currency)
  const period = periodText(row)
  const rate = row.rateTyped && rateWord(row.rate!)
  const { folded = [] } = lists
  return [
    wallet,
    folded.includes('people') && peopleText(row.personIds, lists.people),
    folded.includes('tags') && tagsText(row.tagIds, lists.tags),
    folded.includes('event') && eventText(row.eventId, lists.events),
    date,
    shop,
    price && `was:${price}`,
    period && `period:${period}`,
    originalAmountWord(row),
    row.refund && '!refund',
    rate,
    row.toFinish ? '?' : '',
    folded.includes('note') && row.note && `; ${row.note}`,
  ]
    .filter(Boolean)
    .join(' ')
}

const beforeDiscountText = ({ priceBeforeDiscount }: GridRow, currency: CurrencyCode) =>
  priceBeforeDiscount === null ? '' : editableAmount(Math.abs(priceBeforeDiscount), currency)

/** Where the grid and the details pane keep what a field refused. With no field it starts every key of the row. */
export const rejectionKey = (rowId: string, field: CellField | MarkField | TransferField | '') =>
  `${rowId}:${field}`
