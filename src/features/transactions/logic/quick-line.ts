import type { CurrencyCode } from '@/shared/money/currencies'
import { convertMinor, parseAmount, type ParsedAmount } from '@/shared/money/money'
import { readDay } from './days'
import { sumAmount } from './sum-amount'

type Marked<Kind extends string> = Kind extends unknown
  ? { kind: Kind; start: number; end: number; id: string }
  : never

type Piece =
  | Marked<'item' | 'category' | 'wallet' | 'person' | 'tag' | 'event' | 'shop'>
  | { kind: 'amount'; start: number; end: number; minor: number }
  /** The price typed with `was:`, or the percent typed with `-10%`. */
  | { kind: 'discount'; start: number; end: number; was: number; percent?: undefined }
  | { kind: 'discount'; start: number; end: number; percent: string; was?: undefined }
  | { kind: 'finish'; start: number; end: number }
  | { kind: 'note'; start: number; end: number; text: string }
  | { kind: 'date'; start: number; end: number; date: string }
  | { kind: 'unreadable'; start: number; end: number; reason: string }

export interface TransactionLine {
  date: string
  walletId: string
  /** Unsigned minor units of the wallet's currency. */
  amount: number
  categoryId: string | null
  itemId: string | null
  personIds: string[]
  eventId: string | null
  shopId: string | null
  tagIds: string[]
  note: string
  toFinish: boolean
  /** Unsigned, and more than the amount. */
  priceBeforeDiscount: number | null
}

/** `top` is the add pane's own date and wallet, `receipt` the header of the open receipt. */
type Source = 'typed' | 'top' | 'receipt'

/** What the line says so far, and where each value comes from. */
interface ReadFields {
  currency: CurrencyCode
  /** Minor units of the currency, as paid. Missing until an amount is typed. */
  amount?: number
  priceBeforeDiscount: number | null
  /** The percent typed, when the amount is what it left. */
  percentOff?: string
  categoryId: string | null
  /** Missing when there is no category, or when it is filled from the item. */
  categorySource?: 'typed' | 'item'
  itemId: string | null
  walletId: string
  walletSource: Source
  /** Each once, in the order typed. */
  personIds: string[]
  eventId: string | null
  shopId: string | null
  /** Missing when there is no shop. */
  shopSource?: 'typed' | 'receipt'
  /** Each once, in the order typed. */
  tagIds: string[]
  date: string
  dateSource: Source
  /** Missing when no note is typed. */
  note?: string
  toFinish: boolean
  toFinishSource?: 'typed' | 'no category'
}

/** The name at the end of the text, which the suggestions are for. */
export interface TypingName {
  list: 'item' | 'category' | 'wallet' | 'person' | 'tag' | 'event' | 'shop'
  /** After the marker. */
  start: number
  end: number
  text: string
}

export interface QuickLineReading {
  pieces: Piece[]
  typing?: TypingName
  /** Missing only when the wallet at the top is missing. */
  fields?: ReadFields
  /** Present only when every piece is readable and there is an amount. */
  draft?: TransactionLine
  /** Why Enter saves nothing. */
  cannotSave?: string
  /** What was read in a way the user may not mean, which never stops Enter. */
  warnings: string[]
}

interface Named {
  id: string
  name: string
}

interface QuickLineInput {
  text: string
  /** The active ones. */
  categories: Named[]
  wallets: { id: string; name: string; currency: CurrencyCode }[]
  /** All of them. */
  items: Named[]
  people: Named[]
  events: Named[]
  shops: Named[]
  tags: Named[]
  /** The category last used with each item, by item id. */
  lastCategories: Record<string, string>
  /** The day and wallet of the open receipt or of the add pane, which a line uses unless it says otherwise. */
  date: string
  walletId: string
  /** What else the open receipt gives its lines. Missing when none is open. */
  receipt?: { shopId: string | null }
  today: string
}

interface Word {
  text: string
  start: number
  end: number
}

const amountWord = /^\d+(?:[.,]\d+)?(?:\+\d+(?:[.,]\d+)?)*$/
const quantityWord = /^x\d/i
const percentWord = /^-\d+(?:[.,]\d+)?%$/
const markers = '/$;@#^*!>'
const dayHelp = 'Type a real day, such as date:12-18 or date:2026-12-18.'

const laterPieces: { is: (word: string) => boolean; reason: string }[] = [
  { is: (word) => quantityWord.test(word), reason: 'Quantity comes in milestone 7.' },
  { is: (word) => word.startsWith('*'), reason: 'Price per unit comes in milestone 7.' },
  { is: (word) => word.startsWith('!'), reason: 'Refunds come in milestone 8.' },
  { is: (word) => word.startsWith('>'), reason: 'Transfers come in milestone 8.' },
  { is: (word) => word.startsWith('period:'), reason: 'Periods come in milestone 8.' },
  { is: (word) => word.startsWith('orig:'), reason: 'The original amount comes in milestone 8.' },
  { is: (word) => word.startsWith('rate:'), reason: 'A rate on a line comes in milestone 8.' },
  { is: (word) => word.startsWith('fee:'), reason: 'A transfer fee comes in milestone 8.' },
]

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
  amount: 'amount',
  discount: 'discount',
  category: 'category',
  wallet: 'wallet',
  finish: '? mark',
  date: 'date',
  event: 'event',
  shop: 'shop',
}

export function readQuickLine({
  text,
  categories,
  wallets,
  items,
  people,
  events,
  shops,
  tags,
  lastCategories,
  date,
  walletId,
  receipt,
  today,
}: QuickLineInput): QuickLineReading {
  const topCurrency = wallets.find((wallet) => wallet.id === walletId)?.currency
  if (!topCurrency) {
    return { pieces: [], cannotSave: 'Choose a wallet', warnings: [] }
  }

  const { slots, typing } = readSlots(
    text,
    wordsOf(text),
    { categories, wallets, items, people, tags, events, shops },
    today,
    receipt !== undefined,
  )

  const typedWallet = slots
    .flat()
    .find(
      (slot): slot is Extract<Piece, { kind: 'wallet' }> =>
        'kind' in slot && slot.kind === 'wallet',
    )
  const currency = wallets.find((wallet) => wallet.id === typedWallet?.id)?.currency ?? topCurrency
  const earlier = new Map<Piece['kind'], Piece>()
  const single = slots
    .flatMap((slot) => ('text' in slot ? [readNumber(slot, currency)] : slot))
    .map((piece): Piece => {
      const label = oneOf[piece.kind]
      if (!label) {
        return piece
      }
      const before = earlier.get(piece.kind)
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
      earlier.set(piece.kind, piece)
      return piece
    })

  const amount = first(single, 'amount')
  const discount = readDiscount(first(single, 'discount'), amount?.minor)
  const pieces = single.map((piece) =>
    piece.kind === 'discount' && discount.reason
      ? {
          kind: 'unreadable' as const,
          start: piece.start,
          end: piece.end,
          reason: discount.reason,
        }
      : piece,
  )

  const typedPeople = keepOnce(text, pieces, 'person')
  const typedTags = keepOnce(text, pieces, 'tag')
  const warnings = [
    ...new Set([...typedPeople.warnings, ...typedTags.warnings, ...repeatWarnings(text, pieces)]),
  ]
  const item = first(pieces, 'item')
  const category = first(pieces, 'category')
  const wallet = first(pieces, 'wallet')
  const typedDate = first(pieces, 'date')
  const event = first(pieces, 'event')
  const shop = first(pieces, 'shop')
  const note = first(pieces, 'note')
  const typedFinish = first(pieces, 'finish')
  const lastCategoryId = item && lastCategories[item.id]
  // The category last used with the item may have been archived since.
  const filled = categories.find(({ id }) => id === lastCategoryId)?.id
  const categoryId = category?.id ?? filled ?? null
  const noCategory = categoryId ? undefined : ('no category' as const)
  const filledFrom = filled ? ('item' as const) : undefined
  const top = receipt ? 'receipt' : 'top'
  const shopOfReceipt = receipt?.shopId ? ('receipt' as const) : undefined
  const fields: ReadFields = {
    currency,
    amount: discount.paid ?? amount?.minor,
    priceBeforeDiscount: discount.before ?? null,
    percentOff: discount.percentOff,
    categoryId,
    categorySource: category ? 'typed' : filledFrom,
    itemId: item?.id ?? null,
    walletId: wallet?.id ?? walletId,
    walletSource: wallet ? 'typed' : top,
    personIds: typedPeople.ids,
    tagIds: typedTags.ids,
    eventId: event?.id ?? null,
    shopId: shop?.id ?? receipt?.shopId ?? null,
    shopSource: shop ? 'typed' : shopOfReceipt,
    date: typedDate?.date ?? date,
    dateSource: typedDate ? 'typed' : top,
    note: note?.text,
    toFinish: Boolean(typedFinish) || !categoryId,
    toFinishSource: typedFinish ? 'typed' : noCategory,
  }

  const problem = pieces.find((piece) => piece.kind === 'unreadable')
  if (problem) {
    return { pieces, typing, fields, cannotSave: problem.reason, warnings }
  }
  if (fields.amount === undefined) {
    return { pieces, typing, fields, cannotSave: 'Add an amount', warnings }
  }
  const draft = {
    date: fields.date,
    walletId: fields.walletId,
    amount: fields.amount,
    categoryId: fields.categoryId,
    itemId: fields.itemId,
    personIds: fields.personIds,
    eventId: fields.eventId,
    shopId: fields.shopId,
    tagIds: fields.tagIds,
    note: fields.note ?? '',
    toFinish: fields.toFinish,
    priceBeforeDiscount: fields.priceBeforeDiscount,
  }
  return { pieces, typing, fields, draft, warnings }
}

export const wordsOf = (text: string) =>
  [...text.matchAll(/;|[^\s;]+/g)].map((match): Word => ({
    text: match[0],
    start: match.index,
    end: match.index + match[0].length,
  }))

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
 * An amount and a discount stay words here, because they take their decimals from the wallet,
 * wherever that is typed.
 */
export function readSlots(
  text: string,
  words: Word[],
  lists: Lists,
  today: string,
  onReceipt = false,
) {
  const slots: (Piece[] | Word)[] = []
  let typing: TypingName | undefined
  for (let i = 0; i < words.length;) {
    const word = words[i]!
    typing = undefined
    if (amountWord.test(word.text) || percentWord.test(word.text) || word.text.startsWith('was:')) {
      slots.push(word)
      i++
    } else if (word.text === '?') {
      slots.push([{ kind: 'finish', start: word.start, end: word.end }])
      i++
    } else if (word.text.startsWith(';')) {
      slots.push([readNote(text, word.start)])
      break
    } else if (onReceipt && setOnReceipt(word.text)) {
      slots.push([unread([word], setOnReceipt(word.text)!)])
      i++
    } else if (word.text.startsWith('date:')) {
      slots.push([readDate(word, today)])
      i++
    } else {
      const run = nameRun(words, i)
      const read = readRun(run, lists)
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

const first = <K extends Piece['kind']>(pieces: Piece[], kind: K) =>
  pieces.find((piece): piece is Extract<Piece, { kind: K }> => piece.kind === kind)

export function readWas(word: string, currency: CurrencyCode): ParsedAmount {
  const price = word.slice('was:'.length)
  return price
    ? parseAmount(price, currency)
    : { ok: false, reason: 'Type the price before discount after was:.' }
}

function readNumber(word: Word, currency: CurrencyCode): Piece {
  const { start, end } = word

  if (word.text.startsWith('was:')) {
    const was = readWas(word.text, currency)
    return was.ok
      ? { kind: 'discount', start, end, was: was.minor }
      : { kind: 'unreadable', start, end, reason: was.reason }
  }
  if (percentWord.test(word.text)) {
    return { kind: 'discount', start, end, percent: word.text.slice(1, -1).replace(',', '.') }
  }
  const parsed = sumAmount(word.text, currency)
  return parsed.ok
    ? { kind: 'amount', start, end, minor: parsed.minor }
    : { kind: 'unreadable', start, end, reason: parsed.reason }
}

function readDiscount(
  discount: Extract<Piece, { kind: 'discount' }> | undefined,
  typed: number | undefined,
): { paid?: number; before?: number; percentOff?: string; reason?: string } {
  if (discount?.percent !== undefined) {
    const percent = Number(discount.percent)
    if (percent <= 0 || percent >= 100) {
      return { reason: 'Type a percent above 0 and below 100.' }
    }
    if (typed === undefined) {
      return { reason: 'A percent needs an amount on the line.' }
    }
    const [whole, fraction = ''] = discount.percent.split('.', 2)
    const left = 10 ** (fraction.length + 2) - Number(whole! + fraction)
    // Built from the digits, because 1 - 12.1 / 100 in floating point is not exactly 0.879.
    const paid = convertMinor(typed, Number(`${left}e-${fraction.length + 2}`))
    return paid > 0 && paid < typed
      ? { paid, before: typed, percentOff: discount.percent }
      : { reason: 'The amount is too small for this percent.' }
  }
  return discount && typed !== undefined && discount.was <= typed
    ? { reason: 'The price before discount must be more than the amount.' }
    : { before: discount?.was }
}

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

const endsName = (word: string) =>
  word === '?' ||
  amountWord.test(word) ||
  markers.includes(word[0]!) ||
  quantityWord.test(word) ||
  percentWord.test(word) ||
  /^\w+:/.test(word)

/** A name runs until the next marker or number. */
function nameRun(words: Word[], from: number) {
  let next = from + 1
  while (next < words.length && !endsName(words[next]!.text)) {
    next++
  }
  return words.slice(from, next)
}

export interface Lists {
  categories: Named[]
  wallets: Named[]
  items: Named[]
  people: Named[]
  events: Named[]
  shops: Named[]
  tags: Named[]
}

interface ReadRun {
  pieces: Piece[]
  typing?: TypingName
}

function readRun(run: Word[], lists: Lists): ReadRun {
  const first = run[0]!.text
  const start = run[0]!.start
  const end = run.at(-1)!.end
  const later = laterPieces.find(({ is }) => is(first))
  if (later) {
    return { pieces: [{ kind: 'unreadable', start, end, reason: later.reason }] }
  }
  const named = namedMarkers.find(({ prefix }) => first.startsWith(prefix))
  if (named) {
    return readName(run, lists[named.list], named.kind, named.prefix, lists.items)
  }
  const unknownField = /^\w+:/.exec(first)
  if (unknownField) {
    return {
      pieces: [unread(run, `“${unknownField[0]}” is not a field.`)],
    }
  }
  return readItem(run, lists.items)
}

const unread = (run: Word[], reason: string): Piece => ({
  kind: 'unreadable',
  start: run[0]!.start,
  end: run.at(-1)!.end,
  reason,
})

/** The whole run is the name, so the first words of a longer name never stand for it. */
function readItem(run: Word[], items: Named[]): ReadRun {
  const typed = run.map((word) => word.text).join(' ')
  const found = items.find((item) => item.name.toLowerCase() === typed.toLowerCase())
  const typing: TypingName = {
    list: 'item',
    start: run[0]!.start,
    end: run.at(-1)!.end,
    text: typed,
  }
  const piece: Piece = found
    ? { kind: 'item', start: typing.start, end: typing.end, id: found.id }
    : unread(run, `No item “${typed}”. Pick one, or choose Create …`)
  return { pieces: [piece], typing }
}

function readName(
  run: Word[],
  list: Named[],
  kind: (typeof namedMarkers)[number]['kind'],
  prefix: string,
  items: Named[],
): ReadRun {
  const marker = run[0]!
  const nameStart = marker.start + prefix.length
  const name = marker.text.slice(prefix.length).replaceAll('_', ' ')
  const rest = run.length > 1 ? readItem(run.slice(1), items) : undefined
  const typing = rest?.typing ?? { list: kind, start: nameStart, end: marker.end, text: name }

  if (!name) {
    const reason = `Type ${kind === 'event' ? 'an' : 'a'} ${kind} name after ${prefix}.`
    return { pieces: [unread([marker], reason), ...(rest?.pieces ?? [])], typing }
  }
  const found = list.find((candidate) => candidate.name.toLowerCase() === name.toLowerCase())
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
