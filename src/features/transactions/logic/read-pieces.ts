import type { TypedCategory } from './category-by-name'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { MoneyDirection } from '@/shared/money/direction'
import { numberPattern, parseAmount, type ParsedAmount } from '@/shared/money/money'
import type { NewName } from '@/shared/names/new-name'
import { mainRateReason, parseRate, type ParsedRate } from '@/shared/money/rate'
import { amountOfPrice, type Quantity, type UnitAndSize } from '@/shared/quantity/quantity'
import { readDay } from './days'
import { readPercent } from './percent-off'
import { readOriginalAmount } from './original-amount'
import { readPeriod } from './period'
import { pickUnitHelp, readQuantity, type Word } from './read-quantity'
import { readSignedAmount } from './signed-amount'
import { sumAmount } from '@/shared/money/sum-amount'
import { byName, hasLetter, newName, newNameRefusal, typedCategoryOrWallet } from './typed-name'

type Marked<Kind extends string> = Kind extends unknown
  ? {
      kind: Kind
      start: number
      end: number
      id: string
      /** Only when the list does not have the name yet. */
      newName?: NewName
    }
  : never

export type Piece =
  | Marked<'item' | 'product' | 'category' | 'wallet' | 'person' | 'tag' | 'event' | 'shop'>
  /** What the receipt has and this line does not, typed as `@-name` or `#-name`. */
  | Marked<'dropped person' | 'dropped tag'>
  /** `minor` is worked out from the quantity when a price per unit is typed. */
  | {
      kind: 'amount'
      start: number
      end: number
      minor: number
      pricePerUnit?: number
      /** From the sign, which only a debt line has. */
      direction?: MoneyDirection
    }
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

export interface Named {
  id: string
  name: string
}

/** Its unit and size are its usual ones. */
export interface Product extends UnitAndSize {
  id: string
  name: string
  itemId: string
}

const sum = String.raw`${numberPattern}(?:\+${numberPattern})*`
const amountWord = new RegExp(`^${sum}$`)
/** With whatever is added to it, so that a sum after a sign is refused as one word. */
const signedWord = /^[+\-−]\d[\d.,+\-−]*$/
const quantityWord = /^x\d/i
const quantityWithNoUnit = /^x[\d.,]+$/i
const percentOf = (word: string) => (/^[-−]/.test(word) ? readPercent(word.slice(1)) : undefined)
const markers = '/$;@#^*!>='
export const dayHelp = 'Type a real day, such as date:12-18 or date:2026-12-18.'

export const namedMarkers = [
  { kind: 'category', prefix: '/', list: 'categories' },
  { kind: 'wallet', prefix: '$', list: 'wallets' },
  { kind: 'person', prefix: '@', list: 'people' },
  { kind: 'event', prefix: '^', list: 'events' },
  { kind: 'shop', prefix: 'shop:', list: 'shops' },
  { kind: 'tag', prefix: '#', list: 'tags' },
] as const

export const wordsOf = (text: string) =>
  [...text.matchAll(/;|[^\s;]+/g)].map((match): Word => ({
    text: match[0],
    start: match.index,
    end: match.index + match[0].length,
  }))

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
  typed: Word[],
  lists: Lists,
  today: string,
  receipt?: ReceiptValues,
) {
  const words = typed.flatMap((word) => unglued(word, lists.wallets))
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
      signedWord.test(word.text) ||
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
  if (word.text === '>') {
    return { kind: 'arrow', start: word.start, end: word.end }
  }
  if (word.text.startsWith('date:')) {
    return readDate(word, today)
  }
  return word.text.startsWith('period:') ? readPeriodPiece(word) : undefined
}

const gluedEquals = new RegExp(`^(?:${sum})?=(?:${sum})?$`)

/** `>` and `=` need no space. In a longer name, also a wallet's own, they are letters of it. */
function unglued(word: Word, wallets: Named[]): Word[] {
  let { start } = word
  const parts: Word[] = []
  for (const text of partsOf(word.text, wallets)) {
    parts.push({ text, start, end: start + text.length })
    start += text.length
  }
  return parts
}

function partsOf(text: string, wallets: Named[]): string[] {
  if (gluedEquals.test(text)) {
    return text.split(/(=)/).filter(Boolean)
  }
  const spaced = text.replaceAll('_', ' ').toLowerCase()
  if (wallets.some(({ name }) => `$${name}`.toLowerCase() === spaced)) {
    return [text]
  }
  // Any word splits at a `>` before a wallet, so that a mistyped transfer is no expense.
  const parts = text.split(/^[$>]/.test(text) ? /(>)/ : /(>)(?=\$)/).filter(Boolean)
  if (parts.length > 1) {
    return parts.flatMap((part) => partsOf(part, wallets))
  }
  return text.startsWith('$') ? text.split(/(=)(?=\d)/).filter(Boolean) : [text]
}

/** `=` with the amount after it, if there is one. */
const amountInRun = ([equals, next]: Word[]) =>
  next && equals!.text === '=' && amountWord.test(next.text) ? [equals!, next] : [equals!]

export const first = <K extends Piece['kind']>(pieces: Piece[], kind: K) =>
  pieces.find((piece): piece is Extract<Piece, { kind: K }> => piece.kind === kind)

export function readWas(word: string, currency: CurrencyCode): ParsedAmount {
  const price = word.slice('was:'.length)
  return price
    ? parseAmount(price, currency)
    : { ok: false, reason: 'Type the price before discount after was:.' }
}

export const rateWord = (rate: number) => `rate:${rate}`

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

interface OfLine {
  currency: CurrencyCode
  toCurrency: CurrencyCode | undefined
  mainCurrency: CurrencyCode
  quantity: number | undefined
  onTransfer: boolean
  onDebt: boolean
}

export function readNumber(word: Word, line: OfLine): Piece {
  const piece = readAnyNumber(word, line)
  return piece.kind === 'amount' && piece.minor === 0
    ? unread([word], 'Type an amount above zero.')
    : piece
}

function readAnyNumber(
  word: Word,
  { currency, toCurrency = currency, mainCurrency, quantity, onTransfer, onDebt }: OfLine,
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
  if (signedWord.test(word.text)) {
    return readSigned(word, currency, onDebt)
  }
  const parsed = sumAmount(word.text, currency)
  return parsed.ok
    ? { kind: 'amount', start, end, minor: parsed.minor }
    : { kind: 'unreadable', start, end, reason: parsed.reason }
}

function readSigned({ text, start, end }: Word, currency: CurrencyCode, onDebt: boolean): Piece {
  const unreadable = (reason: string): Piece => ({ kind: 'unreadable', start, end, reason })
  if (!onDebt) {
    return unreadable('A sign is typed only with /debt, such as /debt @ali -500.')
  }
  const amount = readSignedAmount(text, currency)
  return amount.ok
    ? { kind: 'amount', start, end, minor: amount.minor, direction: amount.direction }
    : unreadable(amount.reason)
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
  if (!text.startsWith('= ')) {
    return unreadable('Type what arrived after =, such as = 1950.')
  }
  const parsed = sumAmount(text.slice('= '.length), currency)
  return parsed.ok
    ? { kind: 'amount in', start, end, minor: parsed.minor }
    : unreadable(parsed.reason)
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
  signedWord.test(word) ||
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
  categories: TypedCategory[]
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
      : readName(run, lists[named.list], named.kind, named.prefix, lists, receipt !== undefined)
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
function readItem(run: Word[], lists: Lists): ReadRun {
  const typed = run.map((word) => word.text).join(' ')
  const named = ({ name }: Named) => joined(wordsOf(name)) === joined(run)
  const product = lists.products.find((candidate) => named(candidate))
  const found = product ?? lists.items.find((candidate) => named(candidate))
  const typing: TypingName = {
    list: 'item',
    start: run[0]!.start,
    end: run.at(-1)!.end,
    text: typed,
  }
  if (found) {
    const kind = product ? 'product' : 'item'
    return { pieces: [{ kind, start: typing.start, end: typing.end, id: found.id }], typing }
  }
  const wordless = run.findIndex((_, index) => !isNameWord(run, index))
  if (wordless !== -1) {
    return { pieces: readAroundWordless(run, wordless, lists), typing }
  }
  const refusal = newNameRefusal('item', typed)
  return { pieces: [refusal ? unread(run, refusal) : newPiece('item', typed, typing)], typing }
}

/** A word with a letter, or the `&` of a name such as "fish & chips". */
function isNameWord(run: Word[], index: number) {
  const lettered = (at: number) => hasLetter(run[at]?.text ?? '')
  return lettered(index) || (run[index]!.text === '&' && lettered(index - 1) && lettered(index + 1))
}

/** Words without a letter are a mistyped number or a stray mark, never a name. */
function readAroundWordless(run: Word[], from: number, lists: Lists): Piece[] {
  let to = from + 1
  while (to < run.length && !hasLetter(run[to]!.text)) {
    to++
  }
  const wordless = run.slice(from, to)
  const text = wordless.map((word) => word.text).join(' ')
  const before = run.slice(0, from)
  const after = run.slice(to)
  return [
    ...(before.length > 0 ? readItem(before, lists).pieces : []),
    unread(wordless, `“${text}” is not an amount, and each word of a new item needs a letter.`),
    ...(after.length > 0 ? readItem(after, lists).pieces : []),
  ]
}

function newPiece(
  kind: NewName['list'],
  name: string,
  { start, end }: { start: number; end: number },
): Piece {
  const made = newName(kind, name)
  return { kind, start, end, id: made.id, newName: made }
}

/**
 * The word after a quantity with no unit is the unit while it is typed, and starts the item once it
 * is not. It is never a new item, which a mistyped unit would become.
 */
function readAfterQuantity(run: Word[], lists: Lists): ReadRun {
  const { pieces, typing } = readItem(run, lists)
  const word = run[0]!
  return {
    pieces: pieces.map((piece) =>
      'newName' in piece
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
  onReceipt: boolean,
): ReadRun {
  const marker = run[0]!
  const nameStart = marker.start + prefix.length
  const text = marker.text.slice(prefix.length).replaceAll('_', ' ')
  const name = text.trim()
  const rest = run.length > 1 ? readItem(run.slice(1), lists) : undefined
  const typing = rest?.typing ?? { list: kind, start: nameStart, end: marker.end, text }

  if (!name) {
    const reason = `Type ${kind === 'event' ? 'an' : 'a'} ${kind} name after ${prefix}.`
    return { pieces: [unread([marker], reason), ...(rest?.pieces ?? [])], typing }
  }
  const piece =
    kind === 'category' || kind === 'wallet'
      ? readCategoryOrWallet(marker, list, kind, name, onReceipt)
      : readListName(marker, list, kind, name)
  return { pieces: [piece, ...(rest?.pieces ?? [])], typing }
}

function readCategoryOrWallet(
  marker: Word,
  list: Named[],
  kind: 'category' | 'wallet',
  name: string,
  onReceipt: boolean,
): Piece {
  const { start, end } = marker
  const debt = { byStart: !onReceipt }
  const { id, reason } = typedCategoryOrWallet(kind, list, name, marker.text, debt)
  return id === undefined ? unread([marker], reason) : { kind, start, end, id }
}

function readListName(
  marker: Word,
  list: Named[],
  kind: 'person' | 'tag' | 'event' | 'shop',
  name: string,
): Piece {
  const found = byName(list, name)
  if (found) {
    return { kind, start: marker.start, end: marker.end, id: found.id }
  }
  const refusal = newNameRefusal(kind, name)
  return refusal ? unread([marker], refusal) : newPiece(kind, name, marker)
}

/** Each once, as first typed. */
export function newNamesOf(pieces: Piece[]) {
  const names = pieces.flatMap((piece) => ('newName' in piece ? (piece.newName ?? []) : []))
  return names.filter((name, index) => names.findIndex(({ id }) => id === name.id) === index)
}

export function keepOnce(text: string, pieces: Piece[], kind: 'person' | 'tag') {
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
export const repeats = (earlier: Piece, piece: Piece) =>
  (piece.kind === 'event' || piece.kind === 'shop') &&
  earlier.kind === piece.kind &&
  earlier.id === piece.id
