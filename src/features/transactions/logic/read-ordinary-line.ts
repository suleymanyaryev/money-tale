import { debtCategory } from '@/shared/category/built-in-categories'
import type { PeriodOrNone } from '@/shared/date/period'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { MoneyDirection } from '@/shared/money/direction'
import type { NewName } from '@/shared/names/new-name'
import type { Quantity, QuantityOrNone } from '@/shared/quantity/quantity'
import { filledByName, usualUnitWithSize, type FilledByName, type LastUsed } from './filled-by-name'
import { takePercentOff } from './percent-off'
import { missingOnDebt, readDebt } from './read-debt'
import {
  first,
  keepOnce,
  newNamesOf,
  repeats,
  type Piece,
  type Product,
  type ReceiptValues,
  type TypingName,
} from './read-pieces'
import { newNamesField } from './typed-name'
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
  /** Each once, those of the receipt first and then in the order typed. */
  personIds: string[]
  eventId: string | null
  shopId: string | null
  /** As `personIds`. */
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
  /** Those that entering makes. Their ids stand above until then. */
  newNames?: NewName[]
}

/** What the line says so far. */
type LineValues = Omit<TransactionLine, 'amount'> & {
  /** As paid. Missing until it is typed. */
  amount?: number
}

/** `top` is the add pane's own date and wallet, `receipt` the header of the open receipt. */
type Source = 'typed' | 'top' | 'receipt'

/** Where each value comes from. */
interface LineSources {
  /** Missing when there is no category. */
  categorySource?: 'typed' | 'item' | 'product'
  /** Of the unit and its size. Missing when there is no unit. */
  unitSource?: 'typed' | 'item' | 'product'
  /** Only of a size that a typed unit took from the product. */
  sizeSource?: 'product'
  walletSource: Source
  /** `typed` as soon as the line adds or drops one. Missing when neither the receipt nor the line names anyone. */
  peopleSource?: 'typed' | 'receipt'
  /** Missing when there is no event. */
  eventSource?: 'typed' | 'receipt'
  /** Missing when there is no shop. */
  shopSource?: 'typed' | 'receipt'
  /** As `peopleSource`. */
  tagsSource?: 'typed' | 'receipt'
  dateSource: Source
  toFinishSource?: 'typed' | 'no category'
  /** Minor units, when a price per unit is typed. */
  pricePerUnit?: number
  /** The percent typed, when the amount is what it left. */
  percentOff?: string
}

export interface OrdinaryFields {
  /** Of the wallet. */
  currency: CurrencyCode
  values: LineValues
  sources: LineSources
}

interface OrdinaryReading {
  pieces: Piece[]
  typing: TypingName | undefined
  fields: OrdinaryFields
  /** Present only when every piece is readable and there is an amount. */
  draft?: TransactionLine
  cannotSave?: string
  warnings: string[]
}

export function readOrdinaryLine({
  text,
  pieces: all,
  typing: typedLast,
  onDebt,
  currency,
  categories,
  products,
  units,
  lastUsed,
  date,
  topWallet,
  receipt,
}: {
  text: string
  pieces: Piece[]
  typing: TypingName | undefined
  onDebt: boolean
  /** Of the wallet of the line. */
  currency: CurrencyCode
  categories: { id: string; kind: 'expense' | 'income' | null }[]
  products: Product[]
  units: { id: string }[]
  lastUsed: LastUsed
  /** The date and wallet at the top. */
  date: string
  topWallet: Wallet
  receipt: ReceiptValues | undefined
}): OrdinaryReading {
  const typed = { pieces: all, typing: typedLast }
  const { pieces: single, typing } = onDebt ? readDebt(text, typed, receipt !== undefined) : typed
  const amount = first(single, 'amount')
  const discount = readDiscount(first(single, 'discount'), amount?.minor)
  const productId = first(single, 'product')?.id
  const product = products.find(({ id }) => id === productId)
  const itemId = product?.itemId ?? first(single, 'item')?.id ?? null
  const filled = filledByName(itemId, product, { categories, units, lastUsed })
  const typedCategory = first(single, 'category')?.id
  const categoryId = typedCategory ?? filled.category?.categoryId ?? null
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
  const quantity = readUnit(first(pieces, 'quantity'), filled.unit)
  const typedFinish = first(pieces, 'finish')
  const noCategory = categoryId ? undefined : ('no category' as const)
  const top = receipt ? 'receipt' : 'top'
  const shopOfReceipt = receipt?.shopId ? ('receipt' as const) : undefined
  const eventOfReceipt = receipt?.eventId ? ('receipt' as const) : undefined
  const values: LineValues = {
    kind: 'transaction',
    date: typedDate?.date ?? date,
    walletId: wallet?.id ?? topWallet.id,
    amount: discount.paid ?? amount?.minor,
    direction: amount?.direction,
    categoryId,
    itemId,
    productId: product?.id ?? null,
    personIds: linkedPeople.ids,
    eventId: event?.id ?? receipt?.eventId ?? null,
    shopId: shop?.id ?? receipt?.shopId ?? null,
    tagIds: linkedTags.ids,
    note: first(pieces, 'note')?.text ?? '',
    toFinish: Boolean(typedFinish) || !categoryId,
    priceBeforeDiscount: discount.before ?? null,
    originalAmount: original?.minor ?? null,
    originalCurrency: original?.currency ?? null,
    refund: first(pieces, 'refund') !== undefined,
    rate: first(pieces, 'rate')?.rate ?? null,
    ...quantity.values,
    periodStart: period?.periodStart ?? null,
    periodEnd: period?.periodEnd ?? null,
  }
  const sources: LineSources = {
    categorySource: typedCategory ? 'typed' : filled.category?.source,
    ...quantity.sources,
    walletSource: wallet ? 'typed' : top,
    peopleSource: linkedPeople.source,
    eventSource: event ? 'typed' : eventOfReceipt,
    shopSource: shop ? 'typed' : shopOfReceipt,
    tagsSource: linkedTags.source,
    dateSource: typedDate ? 'typed' : top,
    toFinishSource: typedFinish ? 'typed' : noCategory,
    pricePerUnit: amount?.pricePerUnit,
    percentOff: discount.percentOff,
  }
  const fields = { currency, values, sources }

  const problem = pieces.find((piece) => piece.kind === 'unreadable')
  const cannotSave =
    problem?.reason ?? archivedReason(values.walletId, topWallet) ?? missingOn(values)
  const draft =
    cannotSave || values.amount === undefined
      ? undefined
      : { ...values, amount: values.amount, ...newNamesField(newNamesOf(pieces)) }
  return { pieces, typing, fields, draft, cannotSave, warnings }
}

function missingOn({ amount, categoryId, direction, personIds }: LineValues) {
  if (amount === undefined) {
    return 'Add an amount'
  }
  return categoryId === debtCategory.id ? missingOnDebt(direction, personIds) : undefined
}

/** With a typed unit, a name fills in only the size. */
function readUnit(
  typed: Quantity | undefined,
  filled: FilledByName['unit'],
): { values: QuantityOrNone; sources: Pick<LineSources, 'unitSource' | 'sizeSource'> } {
  if (!typed) {
    return {
      values: { quantity: null, unitId: null, sizeQuantity: null, sizeUnitId: null },
      sources: {},
    }
  }
  const { quantity, unitId, sizeQuantity, sizeUnitId } = typed
  const asTyped = { quantity, unitId, sizeQuantity, sizeUnitId }
  if (!unitId) {
    return { values: { ...asTyped, ...filled?.values }, sources: { unitSource: filled?.source } }
  }
  const usual = usualUnitWithSize(asTyped, filled)
  return {
    values: { ...asTyped, ...usual?.values },
    sources: { unitSource: 'typed', sizeSource: usual && 'product' },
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
