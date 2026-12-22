import { transferCategory } from '@/shared/category/built-in-categories'
import type { PeriodOrNone } from '@/shared/date/period'
import type { CurrencyCode } from '@/shared/money/currencies'
import { parseAmount, type ParsedAmount } from '@/shared/money/money'
import { mainRateReason, parseRate, type ParsedRate } from '@/shared/money/rate'
import {
  amountOfPrice,
  type Quantity,
  type QuantityOrNone,
  type UnitAndSize,
} from '@/shared/quantity/quantity'
import { categoryByName, transferHelp } from './category-by-name'
import { readDay } from './days'
import { readPercent, takePercentOff } from './percent-off'
import { readOriginalAmount } from './original-amount'
import { readPeriod } from './period'
import { pickUnitHelp, readQuantity, type Word } from './read-quantity'
import { readTransfer, type TransferFields, type TransferLine } from './read-transfer'
import { sumAmount } from './sum-amount'

type Marked<Kind extends string> = Kind extends unknown
  ? { kind: Kind; start: number; end: number; id: string }
  : never

export type Piece =
  | Marked<'item' | 'product' | 'category' | 'wallet' | 'person' | 'tag' | 'event' | 'shop'>
  /** What the receipt has and this line does not, typed as `@-name` or `#-name`. */
  | Marked<'dropped person' | 'dropped tag'>
  /** `minor` is worked out from the quantity when a price per unit is typed. */
  | { kind: 'amount'; start: number; end: number; minor: number; pricePerUnit?: number }
  | ({ kind: 'quantity'; start: number; end: number } & Quantity)
  /** The price typed with `was:`, or the percent typed with `-10%`. */
  | { kind: 'discount'; start: number; end: number; was: number; percent?: undefined }
  | { kind: 'discount'; start: number; end: number; percent: string; was?: undefined }
  | { kind: 'period'; start: number; end: number; periodStart: string; periodEnd: string }
  | { kind: 'original amount'; start: number; end: number; minor: number; currency: CurrencyCode }
  | { kind: 'refund'; start: number; end: number }
  | { kind: 'rate'; start: number; end: number; rate: number }
  /** The `>` between the two wallets of a transfer. */
  | { kind: 'arrow'; start: number; end: number }
  /** The amount after `=` in an exchange, of the to wallet. */
  | { kind: 'amount in'; start: number; end: number; minor: number }
  | { kind: 'fee'; start: number; end: number; minor: number }
  | { kind: 'finish'; start: number; end: number }
  | { kind: 'note'; start: number; end: number; text: string }
  | { kind: 'date'; start: number; end: number; date: string }
  | { kind: 'unreadable'; start: number; end: number; reason: string }

export interface TransactionLine extends QuantityOrNone, PeriodOrNone {
  kind: 'transaction'
  date: string
  walletId: string
  /** Unsigned minor units of the wallet's currency. */
  amount: number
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

/** The name at the end of the text, which the suggestions are for. A product is typed in the list `item`. */
export interface TypingName {
  list: 'item' | 'category' | 'wallet' | 'person' | 'tag' | 'event' | 'shop' | 'unit'
  /** After the marker. */
  start: number
  end: number
  text: string
  /** Set while a drop is typed: the names of the receipt, which are all that can be dropped. */
  only?: Named[]
}

/** What the open receipt gives its lines beside the date and wallet. */
export interface ReceiptValues {
  shopId: string | null
  eventId: string | null
  personIds: string[]
  tagIds: string[]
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

interface Named {
  id: string
  name: string
}

export interface LastUsed {
  /** The category last used with each item, by item id. */
  lastCategories: Record<string, string>
  /** The category last used with each product, by product id. */
  lastProductCategories: Record<string, string>
  /** The unit last used with each item, by item id. */
  lastUnits: Record<string, string>
}

/** Its unit and size are its usual ones. */
export interface Product extends UnitAndSize {
  id: string
  name: string
  itemId: string
}

interface QuickLineInput extends LastUsed {
  text: string
  /** The active ones. */
  categories: (Named & { kind: 'expense' | 'income' | null })[]
  /** All of them, because a receipt may keep an archived one. A line can name only an active one. */
  wallets: { id: string; name: string; currency: CurrencyCode; archived?: number }[]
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

const amountWord = /^\d+(?:[.,]\d+)?(?:\+\d+(?:[.,]\d+)?)*$/
const quantityWord = /^x\d/i
const quantityWithNoUnit = /^x[\d.,]+$/i
const percentOf = (word: string) => (word.startsWith('-') ? readPercent(word.slice(1)) : undefined)
const markers = '/$;@#^*!>='
const dayHelp = 'Type a real day, such as date:12-18 or date:2026-12-18.'

export const namedMarkers = [
  { kind: 'category', prefix: '/', list: 'categories' },
  { kind: 'wallet', prefix: '$', list: 'wallets' },
  { kind: 'person', prefix: '@', list: 'people' },
  { kind: 'event', prefix: '^', list: 'events' },
  { kind: 'shop', prefix: 'shop:', list: 'shops' },
  { kind: 'tag', prefix: '#', list: 'tags' },
] as const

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

  const { slots, typing } = readSlots(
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
  const toWallet =
    arrow &&
    first(
      named.filter(({ start }) => start > arrow.start),
      'wallet',
    )
  const toCurrency = wallets.find((wallet) => wallet.id === toWallet?.id)?.currency
  const labelOf = ({ kind, start }: Piece) => {
    if (!arrow || kind !== 'wallet') {
      return oneOf[kind]
    }
    return start < arrow.start ? 'wallet before >' : 'wallet after >'
  }
  const earlier = new Map<string, Piece>()
  const single = slots
    .flatMap((slot) =>
      'text' in slot
        ? [
            readNumber(slot, {
              currency,
              toCurrency,
              mainCurrency,
              quantity: typedQuantity,
              onTransfer: arrow !== undefined,
            }),
          ]
        : slot,
    )
    .map((piece): Piece => {
      const label = labelOf(piece)
      if (!label) {
        return piece
      }
      const before = earlier.get(label)
      if (before) {
        return repeats(before, piece)
          ? piece
          : {
              kind: 'unreadable',
              start: piece.start,
              end: piece.end,
              reason: `A line has one ${label}.`,
            }
      }
      earlier.set(label, piece)
      return piece
    })

  if (arrow) {
    return readTransfer({
      text,
      pieces: single,
      typing,
      arrow: arrow.start,
      nouns: oneOf,
      tags: keepOnce(text, single, 'tag'),
      currency,
      toCurrency,
      mainCurrency,
      date,
      onReceipt: receipt !== undefined,
    })
  }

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
  const cannotSave = problem?.reason ?? archivedReason(fields.walletId, topWallet)
  if (cannotSave) {
    return { pieces, typing, fields, cannotSave, warnings }
  }
  if (fields.amount === undefined) {
    return { pieces, typing, fields, cannotSave: 'Add an amount', warnings }
  }
  const draft: TransactionLine = {
    kind: 'transaction',
    date: fields.date,
    walletId: fields.walletId,
    amount: fields.amount,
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

const archivedReason = (
  walletId: string,
  { id, name, archived }: QuickLineInput['wallets'][number],
) =>
  archived && walletId === id
    ? `“${name}” is archived. Bring it back, type $ and another wallet, or change it on the slip.`
    : undefined

export const wordsOf = (text: string) =>
  [...text.matchAll(/;|[^\s;]+/g)].map((match): Word => ({
    text: match[0],
    start: match.index,
    end: match.index + match[0].length,
  }))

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

/** Why a word cannot stand on a receipt line: every line keeps the date and the shop of its receipt. */
export function setOnReceipt(word: string) {
  const field = /^(date|shop):/.exec(word)?.[1]
  return field && `The ${field} is set on the receipt.`
}

/**
 * An amount and a discount stay words here, because they take their decimals from the wallet, an
 * original amount and a rate because the wallet's currency decides whether they may be typed, and a
 * price per unit because it needs the quantity, wherever those are typed. So does `=` with the
 * amount after it, as one word.
 */
export function readSlots(
  text: string,
  words: Word[],
  lists: Lists,
  today: string,
  receipt?: ReceiptValues,
) {
  const slots: (Piece[] | Word)[] = []
  let typing: TypingName | undefined
  for (let i = 0; i < words.length;) {
    const word = words[i]!
    typing = undefined
    const known = namesToFind(slots, lists)
    const name = wholeName(words, i, known)
    const oneWord = readOneWord(word, today)
    if (name) {
      const read = readItem(name, lists)
      slots.push(read.pieces)
      typing = read.typing
      i += name.length
    } else if (
      amountWord.test(word.text) ||
      percentOf(word.text) ||
      word.text.startsWith('was:') ||
      word.text.startsWith('orig:') ||
      word.text.startsWith('rate:') ||
      word.text.startsWith('fee:') ||
      word.text.startsWith('*')
    ) {
      slots.push(word)
      i++
    } else if (word.text.startsWith('=')) {
      const run = amountInRun(words.slice(i, i + 2))
      slots.push({ text: joined(run), start: word.start, end: run.at(-1)!.end })
      i += run.length
    } else if (word.text.startsWith(';')) {
      slots.push([readNote(text, word.start)])
      break
    } else if (receipt && setOnReceipt(word.text)) {
      slots.push([unread([word], setOnReceipt(word.text)!)])
      i++
    } else if (oneWord) {
      slots.push([oneWord])
      i++
    } else if (quantityWord.test(word.text)) {
      const read = readQuantityRun(words.slice(i), lists.units)
      slots.push(read.pieces)
      typing = read.typing
      i += read.length
    } else {
      const run = nameRun(words, i, known)
      const read = readRun(run, lists, receipt, words[i - 1])
      slots.push(read.pieces)
      typing = read.typing
      i += run.length
    }
  }
  if (/\s$/.test(text)) {
    typing = undefined
  }
  return { slots, typing }
}

/** A piece that is always one word and needs nothing else of the line. */
function readOneWord(word: Word, today: string): Piece | undefined {
  if (word.text === '?') {
    return { kind: 'finish', start: word.start, end: word.end }
  }
  if (word.text.startsWith('!')) {
    return readRefund(word)
  }
  if (word.text.startsWith('>')) {
    return readArrow(word)
  }
  if (word.text.startsWith('date:')) {
    return readDate(word, today)
  }
  return word.text.startsWith('period:') ? readPeriodPiece(word) : undefined
}

/** `=` with the amount after it, if there is one. */
const amountInRun = ([equals, next]: Word[]) =>
  next && equals!.text === '=' && amountWord.test(next.text) ? [equals!, next] : [equals!]

const first = <K extends Piece['kind']>(pieces: Piece[], kind: K) =>
  pieces.find((piece): piece is Extract<Piece, { kind: K }> => piece.kind === kind)

export function readWas(word: string, currency: CurrencyCode): ParsedAmount {
  const price = word.slice('was:'.length)
  return price
    ? parseAmount(price, currency)
    : { ok: false, reason: 'Type the price before discount after was:.' }
}

export function readRate(
  word: string,
  currency: CurrencyCode,
  mainCurrency: CurrencyCode,
): ParsedRate {
  return currency === mainCurrency
    ? { ok: false, reason: mainRateReason(mainCurrency) }
    : parseRate(word.slice('rate:'.length))
}

function readPricePerUnit(
  { text, start, end }: Word,
  currency: CurrencyCode,
  quantity: number | undefined,
): Piece {
  const unreadable = (reason: string): Piece => ({ kind: 'unreadable', start, end, reason })
  const typed = text.slice(1)
  if (!amountWord.test(typed)) {
    return unreadable('Type the price of one unit straight after *, such as *9.62.')
  }
  const price = sumAmount(typed, currency)
  if (!price.ok) {
    return unreadable(price.reason)
  }
  if (quantity === undefined) {
    return unreadable('A price per unit needs a quantity on the line, such as x1.21 kg.')
  }
  const minor = amountOfPrice(price.minor, quantity)
  return { kind: 'amount', start, end, minor, pricePerUnit: price.minor }
}

function readFee({ text, start, end }: Word, currency: CurrencyCode, onTransfer: boolean): Piece {
  const unreadable = (reason: string): Piece => ({ kind: 'unreadable', start, end, reason })
  if (!onTransfer) {
    return unreadable('Only a transfer has a fee. For a fee paid elsewhere, type /commission.')
  }
  const typed = text.slice('fee:'.length)
  if (!amountWord.test(typed)) {
    return unreadable('Type what the bank took after fee:, such as fee:5.')
  }
  const fee = sumAmount(typed, currency)
  if (!fee.ok) {
    return unreadable(fee.reason)
  }
  return fee.minor > 0
    ? { kind: 'fee', start, end, minor: fee.minor }
    : unreadable('A fee must be above zero.')
}

export function readNumber(
  word: Word,
  {
    currency,
    toCurrency = currency,
    mainCurrency,
    quantity,
    onTransfer,
  }: {
    currency: CurrencyCode
    toCurrency: CurrencyCode | undefined
    mainCurrency: CurrencyCode
    quantity: number | undefined
    onTransfer: boolean
  },
): Piece {
  const { start, end } = word

  if (word.text.startsWith('=')) {
    return readAmountIn(word, onTransfer, toCurrency)
  }
  if (word.text.startsWith('was:')) {
    const was = readWas(word.text, currency)
    return was.ok
      ? { kind: 'discount', start, end, was: was.minor }
      : { kind: 'unreadable', start, end, reason: was.reason }
  }
  if (word.text.startsWith('orig:')) {
    const original = readOriginalAmount(word.text.slice('orig:'.length), currency)
    return original.ok
      ? { kind: 'original amount', start, end, minor: original.minor, currency: original.currency }
      : { kind: 'unreadable', start, end, reason: original.reason }
  }
  if (word.text.startsWith('rate:')) {
    return readRatePiece(word, onTransfer, currency, mainCurrency)
  }
  if (word.text.startsWith('fee:')) {
    return readFee(word, currency, onTransfer)
  }
  if (word.text.startsWith('*')) {
    return readPricePerUnit(word, currency, quantity)
  }
  const percent = percentOf(word.text)
  if (percent) {
    return { kind: 'discount', start, end, percent }
  }
  const parsed = sumAmount(word.text, currency)
  return parsed.ok
    ? { kind: 'amount', start, end, minor: parsed.minor }
    : { kind: 'unreadable', start, end, reason: parsed.reason }
}

function readRatePiece(
  { text, start, end }: Word,
  onTransfer: boolean,
  currency: CurrencyCode,
  mainCurrency: CurrencyCode,
): Piece {
  // In a transfer the other wallet may be the one of another currency.
  const read = onTransfer
    ? parseRate(text.slice('rate:'.length))
    : readRate(text, currency, mainCurrency)
  return read.ok
    ? { kind: 'rate', start, end, rate: read.rate }
    : { kind: 'unreadable', start, end, reason: read.reason }
}

function readAmountIn(
  { text, start, end }: Word,
  onTransfer: boolean,
  currency: CurrencyCode,
): Piece {
  const unreadable = (reason: string): Piece => ({ kind: 'unreadable', start, end, reason })
  if (!onTransfer) {
    return unreadable('Only a transfer has =, such as $usd > $cash 100 = 1950.')
  }
  if (text === '=') {
    return unreadable('Type what arrived after =, such as = 1950.')
  }
  if (!text.startsWith('= ')) {
    return unreadable('Put a space on each side of =.')
  }
  const parsed = sumAmount(text.slice('= '.length), currency)
  return parsed.ok
    ? { kind: 'amount in', start, end, minor: parsed.minor }
    : unreadable(parsed.reason)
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

const readArrow = (word: Word): Piece =>
  word.text === '>'
    ? { kind: 'arrow', start: word.start, end: word.end }
    : unread([word], 'Put a space on each side of >.')

function readNote(text: string, start: number): Piece {
  const note = text.slice(start + 1).trim()
  return { kind: 'note', start, end: text.trimEnd().length, text: note }
}

function readDate(word: Word, today: string): Piece {
  const { start, end } = word
  const date = readDay(word.text.slice('date:'.length), today)
  return date
    ? { kind: 'date', start, end, date }
    : { kind: 'unreadable', start, end, reason: dayHelp }
}

function readPeriodPiece({ text, start, end }: Word): Piece {
  const reading = readPeriod(text.slice('period:'.length))
  return reading.ok
    ? { kind: 'period', start, end, ...reading.period }
    : { kind: 'unreadable', start, end, reason: reading.reason }
}

const readRefund = (word: Word): Piece =>
  word.text === '!refund'
    ? { kind: 'refund', start: word.start, end: word.end }
    : unread([word], 'Only !refund goes after !.')

const endsName = (word: string) =>
  word === '?' ||
  amountWord.test(word) ||
  markers.includes(word[0]!) ||
  quantityWord.test(word) ||
  percentOf(word) !== undefined ||
  /^\w+:/.test(word)

/** A name runs until the next marker or number, or after a marker until a known name that has one. */
function nameRun(words: Word[], from: number, known: Named[]) {
  if (endsName(words[from]!.text) && wholeName(words, from + 1, known)) {
    return [words[from]!]
  }
  let next = from + 1
  while (next < words.length && !endsName(words[next]!.text)) {
    next++
  }
  return words.slice(from, next)
}

const joined = (words: Word[]) =>
  words
    .map(({ text }) => text)
    .join(' ')
    .toLowerCase()

/** None once the line has its item, after which a number is a number again. */
function namesToFind(slots: (Piece[] | Word)[], { products, items }: Lists): Named[] {
  const hasItem = slots
    .flat()
    .some((piece) => 'kind' in piece && (piece.kind === 'item' || piece.kind === 'product'))
  return hasItem ? [] : [...products, ...items]
}

/** The longest known name at `from` that `nameRun` would cut, such as Persil 3 kg at its number. */
function wholeName(words: Word[], from: number, known: Named[]) {
  const lengths = known
    .map(({ name }) => wordsOf(name))
    .filter((name) => joined(words.slice(from, from + name.length)) === joined(name))
    .map(({ length }) => length)
  const name = words.slice(from, from + Math.max(0, ...lengths))
  return name.some(({ text }) => endsName(text)) ? name : undefined
}

export interface Lists {
  categories: Named[]
  wallets: Named[]
  items: Named[]
  products: Product[]
  people: Named[]
  events: Named[]
  shops: Named[]
  tags: Named[]
  units: Named[]
}

interface ReadRun {
  pieces: Piece[]
  typing?: TypingName
}

function readQuantityRun(words: Word[], units: Named[]): ReadRun & { length: number } {
  const { length, reading, typing } = readQuantity(words, units)
  const { start } = words[0]!
  const { end } = words[length - 1]!
  return {
    length,
    pieces: [
      reading.ok
        ? { kind: 'quantity', start, end, ...reading.value }
        : { kind: 'unreadable', start, end, reason: reading.reason },
    ],
    typing: typing && { list: 'unit', ...typing },
  }
}

function readRun(
  run: Word[],
  lists: Lists,
  receipt: ReceiptValues | undefined,
  before: Word | undefined,
): ReadRun {
  const first = run[0]!.text
  const named = namedMarkers.find(({ prefix }) => first.startsWith(prefix))
  if (named) {
    return (named.kind === 'person' || named.kind === 'tag') && isDrop(first, lists[named.list])
      ? readDrop(run, lists[named.list], named.kind, lists, receipt)
      : readName(run, lists[named.list], named.kind, named.prefix, lists)
  }
  const unknownField = /^\w+:/.exec(first)
  if (unknownField) {
    return {
      pieces: [unread(run, `“${unknownField[0]}” is not a field.`)],
    }
  }
  return before && quantityWithNoUnit.test(before.text)
    ? readAfterQuantity(run, lists)
    : readItem(run, lists)
}

const unread = (run: Word[], reason: string): Piece => ({
  kind: 'unreadable',
  start: run[0]!.start,
  end: run.at(-1)!.end,
  reason,
})

/** The whole run is the name of an item or a product, so the first words of a longer name never stand for it. */
function readItem(run: Word[], { items, products }: Lists): ReadRun {
  const typed = run.map((word) => word.text).join(' ')
  const named = ({ name }: Named) => joined(wordsOf(name)) === joined(run)
  const product = products.find((candidate) => named(candidate))
  const found = product ?? items.find((candidate) => named(candidate))
  const typing: TypingName = {
    list: 'item',
    start: run[0]!.start,
    end: run.at(-1)!.end,
    text: typed,
  }
  const piece: Piece = found
    ? { kind: product ? 'product' : 'item', start: typing.start, end: typing.end, id: found.id }
    : unread(run, `No item or product “${typed}”. Pick one, or choose Create …`)
  return { pieces: [piece], typing }
}

/** The word after a quantity with no unit is the unit while it is typed, and starts the item once it is not. */
function readAfterQuantity(run: Word[], lists: Lists): ReadRun {
  const { pieces, typing } = readItem(run, lists)
  const word = run[0]!
  return {
    pieces: pieces.map((piece) =>
      piece.kind === 'unreadable'
        ? unread(run, `No unit “${word.text}” and no item “${typing!.text}”. ${pickUnitHelp}`)
        : piece,
    ),
    typing: run.length === 1 ? { list: 'unit', ...word } : typing,
  }
}

/** A person or tag whose own name starts with a minus can still be typed. */
const isDrop = (word: string, list: Named[]) =>
  word[1] === '-' &&
  list.every(({ name }) => name.toLowerCase() !== word.slice(1).replaceAll('_', ' ').toLowerCase())

function readDrop(
  run: Word[],
  list: Named[],
  kind: 'person' | 'tag',
  lists: Lists,
  receipt: ReceiptValues | undefined,
): ReadRun {
  const marker = run[0]!
  const { start, end } = marker
  const rest = run.length > 1 ? readItem(run.slice(1), lists) : undefined
  const refused = (reason: string, typing?: TypingName): ReadRun => ({
    pieces: [unread([marker], reason), ...(rest?.pieces ?? [])],
    typing: rest?.typing ?? typing,
  })
  if (!receipt) {
    return refused(`Only a quick line of an open receipt can drop a ${kind}.`)
  }

  const ids = kind === 'person' ? receipt.personIds : receipt.tagIds
  const only = list.filter(({ id }) => ids.includes(id))
  const text = marker.text.slice(2).replaceAll('_', ' ')
  const typing: TypingName = { list: kind, start: start + 2, end, text, only }
  if (!text) {
    return refused(`Type a ${kind} name after ${marker.text}.`, typing)
  }
  const found = only.find(({ name }) => name.toLowerCase() === text.toLowerCase())
  return found
    ? {
        pieces: [{ kind: `dropped ${kind}`, start, end, id: found.id }, ...(rest?.pieces ?? [])],
        typing: rest?.typing ?? typing,
      }
    : refused(`The receipt has no ${kind} “${text}”.`, typing)
}

function readName(
  run: Word[],
  list: Named[],
  kind: (typeof namedMarkers)[number]['kind'],
  prefix: string,
  lists: Lists,
): ReadRun {
  const marker = run[0]!
  const nameStart = marker.start + prefix.length
  const name = marker.text.slice(prefix.length).replaceAll('_', ' ')
  const rest = run.length > 1 ? readItem(run.slice(1), lists) : undefined
  const typing = rest?.typing ?? { list: kind, start: nameStart, end: marker.end, text: name }

  if (!name) {
    const reason = `Type ${kind === 'event' ? 'an' : 'a'} ${kind} name after ${prefix}.`
    return { pieces: [unread([marker], reason), ...(rest?.pieces ?? [])], typing }
  }
  const found =
    kind === 'category'
      ? categoryByName(list, name)
      : list.find((candidate) => candidate.name.toLowerCase() === name.toLowerCase())
  if (kind === 'category' && found?.id === transferCategory.id) {
    return { pieces: [unread([marker], transferHelp), ...(rest?.pieces ?? [])], typing }
  }
  const unknown = {
    category: `No category “${name}”. Categories are added on the Categories page.`,
    wallet: `No wallet “${name}”.`,
    person: `No person “${name}”. Pick one, or choose Create …`,
    event: `No event “${name}”. Pick one, or choose Create …`,
    shop: `No shop “${name}”. Pick one, or choose Create …`,
    tag: `No tag “${name}”. Pick one, or choose Create …`,
  }[kind]
  const piece: Piece = found
    ? { kind, start: marker.start, end: marker.end, id: found.id }
    : unread([marker], unknown)
  return { pieces: [piece, ...(rest?.pieces ?? [])], typing }
}
