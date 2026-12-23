import { debtCategory } from '@/shared/category/built-in-categories'
import type { PeriodOrNone } from '@/shared/date/period'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { MoneyDirection } from '@/shared/money/direction'
import type { Quantity, QuantityOrNone } from '@/shared/quantity/quantity'
import { takePercentOff } from './percent-off'
import { missingOnDebt, readDebt } from './read-debt'
import {
  first,
  readNumber,
  readSlots,
  wordsOf,
  type Named,
  type Piece,
  type Product,
  type ReceiptValues,
  type TypingName,
} from './read-pieces'
import { readTransfer, type TransferFields, type TransferLine } from './read-transfer'
import type { Wallet } from './wallet'

export interface TransactionLine extends QuantityOrNone, PeriodOrNone {
  kind: 'transaction'
  date: string
  walletId: string
  /** Unsigned minor units of the wallet's currency. */
  amount: number
  /** Only of a debt transaction. */
  direction?: MoneyDirection
  categoryId: string | null
  itemId: string | null
  productId: string | null
  personIds: string[]
  eventId: string | null
  shopId: string | null
  tagIds: string[]
  note: string
  toFinish: boolean
  /** Unsigned, and more than the amount. */
  priceBeforeDiscount: number | null
  /** Unsigned minor units of `originalCurrency`. */
  originalAmount: number | null
  originalCurrency: CurrencyCode | null
  refund: boolean
  /** None when it is the one of the rate list. */
  rate: number | null
}

/** `top` is the add pane's own date and wallet, `receipt` the header of the open receipt. */
type Source = 'typed' | 'top' | 'receipt'

/** What the line says so far, and where each value comes from. */
interface ReadFields extends QuantityOrNone, PeriodOrNone {
  currency: CurrencyCode
  /** Minor units of the currency, as paid. Missing until an amount is typed. */
  amount?: number
  /** From the sign of the amount on a debt line. */
  direction?: MoneyDirection
  /** Minor units, when a price per unit is typed. */
  pricePerUnit?: number
  priceBeforeDiscount: number | null
  /** The percent typed, when the amount is what it left. */
  percentOff?: string
  /** Minor units of `originalCurrency`. */
  originalAmount: number | null
  originalCurrency: CurrencyCode | null
  refund: boolean
  /** The one typed for this line. */
  rate: number | null
  categoryId: string | null
  /** Missing when there is no category, or when it is filled from the item. */
  categorySource?: 'typed' | 'item' | 'product'
  itemId: string | null
  /** Its item is `itemId`. */
  productId: string | null
  /** Of the unit and its size. Missing when there is no unit. */
  unitSource?: 'typed' | 'item' | 'product'
  walletId: string
  walletSource: Source
  /** Each once, those of the receipt first and then in the order typed. */
  personIds: string[]
  /** `typed` as soon as the line adds or drops one. Missing when neither the receipt nor the line names anyone. */
  peopleSource?: 'typed' | 'receipt'
  eventId: string | null
  /** Missing when there is no event. */
  eventSource?: 'typed' | 'receipt'
  shopId: string | null
  /** Missing when there is no shop. */
  shopSource?: 'typed' | 'receipt'
  /** Each once, those of the receipt first and then in the order typed. */
  tagIds: string[]
  /** As `peopleSource`. */
  tagsSource?: 'typed' | 'receipt'
  date: string
  dateSource: Source
  /** Missing when no note is typed. */
  note?: string
  toFinish: boolean
  toFinishSource?: 'typed' | 'no category'
}

export interface QuickLineReading {
  pieces: Piece[]
  typing?: TypingName
  /** Of an ordinary line. Missing on a transfer line, and when the wallet at the top is missing. */
  fields?: ReadFields
  /** Of a line with `>`. */
  transferFields?: TransferFields
  /** Present only when every piece is readable and there is an amount. */
  draft?: TransactionLine
  /** As `draft`, for a transfer line. A line gives one or the other. */
  transferDraft?: TransferLine
  /** Why Enter saves nothing. */
  cannotSave?: string
  /** What was read in a way the user may not mean, which never stops Enter. */
  warnings: string[]
}

export interface LastUsed {
  /** The category last used with each item, by item id. */
  lastCategories: Record<string, string>
  /** The category last used with each product, by product id. */
  lastProductCategories: Record<string, string>
  /** The unit last used with each item, by item id. */
  lastUnits: Record<string, string>
}

interface QuickLineInput extends LastUsed {
  text: string
  /** The active ones. */
  categories: (Named & { kind: 'expense' | 'income' | null })[]
  /** All of them, because a receipt may keep an archived one. A line can name only an active one. */
  wallets: Wallet[]
  /** All of them. */
  items: Named[]
  products: Product[]
  people: Named[]
  events: Named[]
  shops: Named[]
  tags: Named[]
  units: Named[]
  /** The day and wallet of the open receipt or of the add pane, which a line uses unless it says otherwise. */
  date: string
  walletId: string
  /** Missing when no receipt is open. */
  receipt?: ReceiptValues
  mainCurrency: CurrencyCode
  today: string
}

const oneOf: Partial<Record<Piece['kind'], string>> = {
  item: 'item',
  product: 'item',
  amount: 'amount',
  quantity: 'quantity',
  discount: 'discount',
  period: 'period',
  'original amount': 'original amount',
  refund: '!refund mark',
  rate: 'rate',
  category: 'category',
  wallet: 'wallet',
  finish: '? mark',
  date: 'date',
  event: 'event',
  shop: 'shop',
  arrow: '>',
  'amount in': 'amount after =',
  fee: 'fee',
}

export function readQuickLine({
  text,
  categories,
  wallets,
  items,
  products,
  people,
  events,
  shops,
  tags,
  units,
  lastCategories,
  lastProductCategories,
  lastUnits,
  date,
  walletId,
  receipt,
  mainCurrency,
  today,
}: QuickLineInput): QuickLineReading {
  const topWallet = wallets.find((wallet) => wallet.id === walletId)
  if (!topWallet) {
    return { pieces: [], cannotSave: 'Choose a wallet', warnings: [] }
  }

  const { slots, typing: typedLast } = readSlots(
    text,
    wordsOf(text),
    {
      categories,
      wallets: wallets.filter(({ archived }) => !archived),
      items,
      products,
      people,
      tags,
      events,
      shops,
      units,
    },
    today,
    receipt,
  )

  const named = slots.flatMap((slot) => ('text' in slot ? [] : slot))
  const typedWallet = first(named, 'wallet')
  const typedQuantity = first(named, 'quantity')?.quantity
  const currency =
    wallets.find((wallet) => wallet.id === typedWallet?.id)?.currency ?? topWallet.currency
  const arrow = first(named, 'arrow')
  const onDebt = first(named, 'category')?.id === debtCategory.id
  const toWallet =
    arrow &&
    first(
      named.filter(({ start }) => start > arrow.start),
      'wallet',
    )
  const toCurrency = wallets.find((wallet) => wallet.id === toWallet?.id)?.currency
  const all = slots.flatMap((slot) =>
    'text' in slot
      ? [
          readNumber(slot, {
            currency,
            toCurrency,
            mainCurrency,
            quantity: typedQuantity,
            onTransfer: arrow !== undefined,
            onDebt,
          }),
        ]
      : slot,
  )
  const once = refuseRepeats(all, arrow?.start)

  if (arrow) {
    return readTransfer({
      text,
      pieces: once,
      typing: typedLast,
      arrow: arrow.start,
      nouns: oneOf,
      tags: keepOnce(text, once, 'tag'),
      currency,
      toCurrency,
      mainCurrency,
      date,
      onReceipt: receipt !== undefined,
    })
  }

  const typed = { pieces: once, typing: typedLast }
  const { pieces: single, typing } = onDebt ? readDebt(text, typed, receipt !== undefined) : typed
  const amount = first(single, 'amount')
  const discount = readDiscount(first(single, 'discount'), amount?.minor)
  const productId = first(single, 'product')?.id
  const product = products.find(({ id }) => id === productId)
  const itemId = product?.itemId ?? first(single, 'item')?.id ?? null
  // The category last used may have been archived since.
  const active = (last: string | undefined) => categories.find(({ id }) => id === last)?.id
  const filled = readCategory(
    first(single, 'category')?.id,
    active(lastProductCategories[product?.id ?? '']),
    active(lastCategories[itemId ?? '']),
  )
  const { categoryId } = filled
  const ofExpense = categories.find(({ id }) => id === categoryId)?.kind === 'expense'
  const refused: Partial<Record<Piece['kind'], string>> = {
    discount: discount.reason,
    refund: ofExpense ? undefined : 'A refund needs an expense category.',
  }
  const pieces = single.map((piece): Piece => {
    const { kind, start, end } = piece
    const reason = refused[kind]
    return reason ? { kind: 'unreadable', start, end, reason } : piece
  })

  const linkedPeople = readLinked(text, pieces, 'person', receipt?.personIds)
  const linkedTags = readLinked(text, pieces, 'tag', receipt?.tagIds)
  const warnings = [
    ...new Set([...linkedPeople.warnings, ...linkedTags.warnings, ...repeatWarnings(text, pieces)]),
  ]
  const original = first(pieces, 'original amount')
  const wallet = first(pieces, 'wallet')
  const period = first(pieces, 'period')
  const typedDate = first(pieces, 'date')
  const event = first(pieces, 'event')
  const shop = first(pieces, 'shop')
  const note = first(pieces, 'note')
  const quantity = readUnit(
    first(pieces, 'quantity'),
    product,
    lastUnitId(itemId, lastUnits, units),
  )
  const typedFinish = first(pieces, 'finish')
  const noCategory = categoryId ? undefined : ('no category' as const)
  const top = receipt ? 'receipt' : 'top'
  const shopOfReceipt = receipt?.shopId ? ('receipt' as const) : undefined
  const eventOfReceipt = receipt?.eventId ? ('receipt' as const) : undefined
  const fields: ReadFields = {
    currency,
    amount: discount.paid ?? amount?.minor,
    direction: amount?.direction,
    pricePerUnit: amount?.pricePerUnit,
    priceBeforeDiscount: discount.before ?? null,
    percentOff: discount.percentOff,
    periodStart: period?.periodStart ?? null,
    periodEnd: period?.periodEnd ?? null,
    originalAmount: original?.minor ?? null,
    originalCurrency: original?.currency ?? null,
    refund: first(pieces, 'refund') !== undefined,
    rate: first(pieces, 'rate')?.rate ?? null,
    ...filled,
    itemId,
    productId: product?.id ?? null,
    ...quantity,
    walletId: wallet?.id ?? walletId,
    walletSource: wallet ? 'typed' : top,
    personIds: linkedPeople.ids,
    peopleSource: linkedPeople.source,
    tagIds: linkedTags.ids,
    tagsSource: linkedTags.source,
    eventId: event?.id ?? receipt?.eventId ?? null,
    eventSource: event ? 'typed' : eventOfReceipt,
    shopId: shop?.id ?? receipt?.shopId ?? null,
    shopSource: shop ? 'typed' : shopOfReceipt,
    date: typedDate?.date ?? date,
    dateSource: typedDate ? 'typed' : top,
    note: note?.text,
    toFinish: Boolean(typedFinish) || !categoryId,
    toFinishSource: typedFinish ? 'typed' : noCategory,
  }

  const problem = pieces.find((piece) => piece.kind === 'unreadable')
  const cannotSave =
    problem?.reason ?? archivedReason(fields.walletId, topWallet) ?? missingOn(fields)
  if (cannotSave || fields.amount === undefined) {
    return { pieces, typing, fields, cannotSave, warnings }
  }
  const draft: TransactionLine = {
    kind: 'transaction',
    date: fields.date,
    walletId: fields.walletId,
    amount: fields.amount,
    direction: fields.direction,
    categoryId: fields.categoryId,
    itemId: fields.itemId,
    productId: fields.productId,
    personIds: fields.personIds,
    eventId: fields.eventId,
    shopId: fields.shopId,
    tagIds: fields.tagIds,
    note: fields.note ?? '',
    toFinish: fields.toFinish,
    priceBeforeDiscount: fields.priceBeforeDiscount,
    originalAmount: fields.originalAmount,
    originalCurrency: fields.originalCurrency,
    refund: fields.refund,
    rate: fields.rate,
    quantity: fields.quantity,
    unitId: fields.unitId,
    sizeQuantity: fields.sizeQuantity,
    sizeUnitId: fields.sizeUnitId,
    periodStart: fields.periodStart,
    periodEnd: fields.periodEnd,
  }
  return { pieces, typing, fields, draft, warnings }
}

/** `arrow` is where `>` stands. */
function refuseRepeats(pieces: Piece[], arrow: number | undefined) {
  const labelOf = ({ kind, start }: Piece) => {
    if (arrow === undefined || kind !== 'wallet') {
      return oneOf[kind]
    }
    return start < arrow ? 'wallet before >' : 'wallet after >'
  }
  const earlier = new Map<string, Piece>()
  return pieces.map((piece): Piece => {
    const label = labelOf(piece)
    if (!label) {
      return piece
    }
    const before = earlier.get(label)
    if (before) {
      const { start, end } = piece
      return repeats(before, piece)
        ? piece
        : { kind: 'unreadable', start, end, reason: `A line has one ${label}.` }
    }
    earlier.set(label, piece)
    return piece
  })
}

function missingOn({ amount, categoryId, direction, personIds }: ReadFields) {
  if (amount === undefined) {
    return 'Add an amount'
  }
  return categoryId === debtCategory.id ? missingOnDebt(direction, personIds) : undefined
}

export function readCategory(
  typed: string | undefined,
  ofProduct: string | undefined,
  ofItem: string | undefined,
): Pick<ReadFields, 'categoryId' | 'categorySource'> {
  if (typed) {
    return { categoryId: typed, categorySource: 'typed' }
  }
  if (ofProduct) {
    return { categoryId: ofProduct, categorySource: 'product' }
  }
  return ofItem ? { categoryId: ofItem, categorySource: 'item' } : { categoryId: null }
}

/** The unit last used with the item may be gone since. */
export const lastUnitId = (
  itemId: string | null,
  lastUnits: Record<string, string>,
  units: Named[],
) => units.find(({ id }) => itemId && id === lastUnits[itemId])?.id

/** What a product or an item fills in is only for a typed quantity that names no unit. */
function readUnit(
  typed: Quantity | undefined,
  product: Product | undefined,
  ofItem: string | undefined,
): Pick<ReadFields, keyof Quantity | 'unitSource'> {
  if (!typed) {
    return { quantity: null, unitId: null, sizeQuantity: null, sizeUnitId: null }
  }
  const { quantity, unitId, sizeQuantity, sizeUnitId } = typed
  if (product && !unitId) {
    return {
      quantity,
      unitId: product.unitId,
      unitSource: product.unitId ? 'product' : undefined,
      sizeQuantity: product.sizeQuantity,
      sizeUnitId: product.sizeUnitId,
    }
  }
  const filled = ofItem ? ('item' as const) : undefined
  return {
    quantity,
    unitId: unitId ?? ofItem ?? null,
    unitSource: unitId ? 'typed' : filled,
    sizeQuantity,
    sizeUnitId,
  }
}

const archivedReason = (walletId: string, { id, name, archived }: Wallet) =>
  archived && walletId === id
    ? `“${name}” is archived. Bring it back, type $ and another wallet, or change it on the slip.`
    : undefined

function readLinked(
  text: string,
  pieces: Piece[],
  kind: 'person' | 'tag',
  ofReceipt: string[] = [],
) {
  const typed = keepOnce(text, pieces, kind)
  const dropped = `dropped ${kind}` as const
  const drops = new Set<string>()
  for (const piece of pieces) {
    if (piece.kind === dropped) {
      drops.add(piece.id)
    }
  }
  const kept = ofReceipt.filter((id) => !drops.has(id))
  const fromReceipt = ofReceipt.length > 0 ? ('receipt' as const) : undefined
  return {
    ids: [...new Set([...kept, ...typed.ids])],
    source: typed.ids.length + drops.size > 0 ? ('typed' as const) : fromReceipt,
    warnings: typed.warnings,
  }
}

function keepOnce(text: string, pieces: Piece[], kind: 'person' | 'tag') {
  const ids: string[] = []
  const warnings: string[] = []
  for (const piece of pieces) {
    if (piece.kind !== kind) {
      continue
    }
    if (ids.includes(piece.id)) {
      warnings.push(`${text.slice(piece.start, piece.end)} twice, kept once`)
    } else {
      ids.push(piece.id)
    }
  }
  return { ids, warnings }
}

/** The same event or shop typed again, which a line keeps once. */
const repeats = (earlier: Piece, piece: Piece) =>
  (piece.kind === 'event' || piece.kind === 'shop') &&
  earlier.kind === piece.kind &&
  earlier.id === piece.id

function repeatWarnings(text: string, pieces: Piece[]) {
  return pieces
    .filter((piece, index) => pieces.slice(0, index).some((earlier) => repeats(earlier, piece)))
    .map((piece) => `${text.slice(piece.start, piece.end)} twice, kept once`)
}

function readDiscount(
  discount: Extract<Piece, { kind: 'discount' }> | undefined,
  typed: number | undefined,
): { paid?: number; before?: number; percentOff?: string; reason?: string } {
  if (discount?.percent !== undefined) {
    if (typed === undefined) {
      return { reason: 'A percent needs an amount on the line.' }
    }
    const paid = takePercentOff(typed, discount.percent)
    return paid.ok
      ? { paid: paid.minor, before: typed, percentOff: discount.percent }
      : { reason: paid.reason }
  }
  return discount && typed !== undefined && discount.was <= typed
    ? { reason: 'The price before discount must be more than the amount.' }
    : { before: discount?.was }
}
