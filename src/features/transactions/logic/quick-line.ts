import type { CurrencyCode } from '@/shared/money/currencies'
import { readDay } from './days'
import { sumAmount } from './sum-amount'

type Piece =
  | { kind: 'item'; start: number; end: number; itemId: string }
  | { kind: 'amount'; start: number; end: number; minor: number }
  | { kind: 'category'; start: number; end: number; categoryId: string }
  | { kind: 'wallet'; start: number; end: number; walletId: string }
  | { kind: 'person'; start: number; end: number; personId: string }
  | { kind: 'event'; start: number; end: number; eventId: string }
  | { kind: 'shop'; start: number; end: number; shopId: string }
  | { kind: 'tag'; start: number; end: number; tagId: string }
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
}

/** What the line says so far, and where each value comes from. */
interface ReadFields {
  currency: CurrencyCode
  /** Minor units of the currency. Missing until an amount is typed. */
  amount?: number
  categoryId: string | null
  /** Missing when there is no category, or when it is filled from the item. */
  categorySource?: 'typed' | 'item'
  itemId: string | null
  walletId: string
  walletSource: 'typed' | 'top'
  /** Each once, in the order typed. */
  personIds: string[]
  eventId: string | null
  shopId: string | null
  /** Each once, in the order typed. */
  tagIds: string[]
  date: string
  dateSource: 'typed' | 'top'
  /** Missing when no note is typed. */
  note?: string
  toFinish: boolean
  toFinishSource?: 'typed' | 'no category'
}

/** The name at the end of the text, which the suggestions are for. */
interface TypingName {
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
  /** The add pane's day and wallet, which a line uses unless it says otherwise. */
  date: string
  walletId: string
  today: string
}

interface Word {
  text: string
  start: number
  end: number
}

/** A name after a marker is one word, so `_` stands for each space. */
export const oneWord = (name: string) => name.replaceAll(' ', '_')

const amountWord = /^\d+(?:[.,]\d+)?(?:\+\d+(?:[.,]\d+)?)*$/
const quantityWord = /^x\d/i
const discountWord = /^-\d+%$/
const markers = '/$;@#^*!>'
const dayHelp = 'Type a real day, such as date:12-18 or date:2026-12-18.'

const laterPieces: { is: (word: string) => boolean; reason: string }[] = [
  { is: (word) => quantityWord.test(word), reason: 'Quantity comes in milestone 7.' },
  { is: (word) => word.startsWith('*'), reason: 'Price per unit comes in milestone 7.' },
  { is: (word) => word.startsWith('was:'), reason: 'Discounts come in milestone 6.' },
  { is: (word) => discountWord.test(word), reason: 'Discounts come in milestone 6.' },
  { is: (word) => word.startsWith('!'), reason: 'Refunds come in milestone 8.' },
  { is: (word) => word.startsWith('>'), reason: 'Transfers come in milestone 8.' },
  { is: (word) => word.startsWith('period:'), reason: 'Periods come in milestone 8.' },
  { is: (word) => word.startsWith('orig:'), reason: 'The original amount comes in milestone 8.' },
  { is: (word) => word.startsWith('rate:'), reason: 'A rate on a line comes in milestone 8.' },
  { is: (word) => word.startsWith('fee:'), reason: 'A transfer fee comes in milestone 8.' },
]

const oneOf: Partial<Record<Piece['kind'], string>> = {
  item: 'item',
  amount: 'amount',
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
  )

  const typedWallet = slots
    .flat()
    .find(
      (slot): slot is Extract<Piece, { kind: 'wallet' }> =>
        'kind' in slot && slot.kind === 'wallet',
    )
  const currency =
    wallets.find((wallet) => wallet.id === typedWallet?.walletId)?.currency ?? topCurrency
  const earlier = new Map<Piece['kind'], Piece>()
  const pieces = slots
    .flatMap((slot) => ('text' in slot ? [readAmount(slot, currency)] : slot))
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

  const typedPeople = keepOnce(
    text,
    pieces
      .filter((piece) => piece.kind === 'person')
      .map((piece) => ({ ...piece, id: piece.personId })),
  )
  const typedTags = keepOnce(
    text,
    pieces.filter((piece) => piece.kind === 'tag').map((piece) => ({ ...piece, id: piece.tagId })),
  )
  const warnings = [
    ...new Set([...typedPeople.warnings, ...typedTags.warnings, ...repeatWarnings(text, pieces)]),
  ]
  const amount = first(pieces, 'amount')
  const item = first(pieces, 'item')
  const category = first(pieces, 'category')
  const wallet = first(pieces, 'wallet')
  const typedDate = first(pieces, 'date')
  const event = first(pieces, 'event')
  const shop = first(pieces, 'shop')
  const note = first(pieces, 'note')
  const typedFinish = first(pieces, 'finish')
  const lastCategoryId = item && lastCategories[item.itemId]
  // The category last used with the item may have been archived since.
  const filled = categories.find(({ id }) => id === lastCategoryId)?.id
  const categoryId = category?.categoryId ?? filled ?? null
  const noCategory = categoryId ? undefined : ('no category' as const)
  const filledFrom = filled ? ('item' as const) : undefined
  const fields: ReadFields = {
    currency,
    amount: amount?.minor,
    categoryId,
    categorySource: category ? 'typed' : filledFrom,
    itemId: item?.itemId ?? null,
    walletId: wallet?.walletId ?? walletId,
    walletSource: wallet ? 'typed' : 'top',
    personIds: typedPeople.ids,
    tagIds: typedTags.ids,
    eventId: event?.eventId ?? null,
    shopId: shop?.shopId ?? null,
    date: typedDate?.date ?? date,
    dateSource: typedDate ? 'typed' : 'top',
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
  }
  return { pieces, typing, fields, draft, warnings }
}

const wordsOf = (text: string) =>
  [...text.matchAll(/;|[^\s;]+/g)].map((match): Word => ({
    text: match[0],
    start: match.index,
    end: match.index + match[0].length,
  }))

const cellMarkers = {
  person: { prefix: '@', only: 'Only @ people go here.' },
  tag: { prefix: '#', only: 'Only # tags go here.' },
  event: { prefix: '^', only: 'Only ^ events go here.' },
  shop: { prefix: 'shop:', only: 'Only shop: goes here.' },
}

function markerId(piece: Piece) {
  switch (piece.kind) {
    case 'person': {
      return piece.personId
    }
    case 'tag': {
      return piece.tagId
    }
    case 'event': {
      return piece.eventId
    }
    case 'shop': {
      return piece.shopId
    }
    case 'item':
    case 'amount':
    case 'category':
    case 'wallet':
    case 'finish':
    case 'note':
    case 'date':
    case 'unreadable': {
      return undefined
    }
  }
}

/**
 * What a grid cell or a details row of one marker holds, read as the line reads it, so a cell and
 * the line never disagree. Each id once, in the order typed. A piece of any other kind is refused.
 * `typing` is the name at the end, which the suggestions are for, whatever its list.
 */
export function readMarkerCell(
  text: string,
  marker: keyof typeof cellMarkers,
  lists: Omit<Lists, 'categories' | 'wallets'>,
): { ids: string[]; reason?: string; typing?: TypingName } {
  const { prefix, only } = cellMarkers[marker]
  // Dates are not read here, so any day will do for the words that look like one.
  const { slots, typing } = readSlots(
    text,
    wordsOf(text),
    { ...lists, categories: [], wallets: [] },
    '',
  )
  const ids = new Set<string>()
  const refused = (reason: string) => ({ ids: [...ids], reason, typing })
  for (const slot of slots) {
    if ('text' in slot) {
      return refused(only)
    }
    for (const piece of slot) {
      if (piece.kind === marker) {
        ids.add(markerId(piece)!)
      } else if (piece.kind === 'unreadable' && text.startsWith(prefix, piece.start)) {
        return refused(piece.reason)
      } else {
        return refused(only)
      }
    }
  }
  const oneOnly = (marker === 'event' || marker === 'shop') && ids.size > 1
  return oneOnly ? refused(`Only one ${marker} goes here.`) : { ids: [...ids], typing }
}

function keepOnce(text: string, found: { id: string; start: number; end: number }[]) {
  const ids: string[] = []
  const warnings: string[] = []
  for (const { id, start, end } of found) {
    if (ids.includes(id)) {
      warnings.push(`${text.slice(start, end)} twice, kept once`)
    } else {
      ids.push(id)
    }
  }
  return { ids, warnings }
}

/** The same event or shop typed again, which a line keeps once. */
const repeats = (earlier: Piece, piece: Piece) =>
  (earlier.kind === 'event' && piece.kind === 'event' && earlier.eventId === piece.eventId) ||
  (earlier.kind === 'shop' && piece.kind === 'shop' && earlier.shopId === piece.shopId)

function repeatWarnings(text: string, pieces: Piece[]) {
  return pieces
    .filter((piece, index) => pieces.slice(0, index).some((earlier) => repeats(earlier, piece)))
    .map((piece) => `${text.slice(piece.start, piece.end)} twice, kept once`)
}

/** An amount stays a word here, because it takes its decimals from the wallet, wherever that is typed. */
function readSlots(text: string, words: Word[], lists: Lists, today: string) {
  const slots: (Piece[] | Word)[] = []
  let typing: TypingName | undefined
  for (let i = 0; i < words.length;) {
    const word = words[i]!
    typing = undefined
    if (amountWord.test(word.text)) {
      slots.push(word)
      i++
    } else if (word.text === '?') {
      slots.push([{ kind: 'finish', start: word.start, end: word.end }])
      i++
    } else if (word.text.startsWith(';')) {
      slots.push([readNote(text, word.start)])
      break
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

function readAmount(word: Word, currency: CurrencyCode): Piece {
  const { start, end } = word

  const parsed = sumAmount(word.text, currency)
  return parsed.ok
    ? { kind: 'amount', start, end, minor: parsed.minor }
    : { kind: 'unreadable', start, end, reason: parsed.reason }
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
  discountWord.test(word) ||
  /^\w+:/.test(word)

/** A name runs until the next marker or number. */
function nameRun(words: Word[], from: number) {
  let next = from + 1
  while (next < words.length && !endsName(words[next]!.text)) {
    next++
  }
  return words.slice(from, next)
}

interface Lists {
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
  if (first.startsWith('/')) {
    return readName(run, lists.categories, 'category', lists.items, (categoryId) => ({
      categoryId,
    }))
  }
  if (first.startsWith('$')) {
    return readName(run, lists.wallets, 'wallet', lists.items, (walletId) => ({ walletId }))
  }
  if (first.startsWith('@')) {
    return readName(run, lists.people, 'person', lists.items, (personId) => ({ personId }))
  }
  if (first.startsWith('^')) {
    return readName(run, lists.events, 'event', lists.items, (eventId) => ({ eventId }))
  }
  if (first.startsWith('shop:')) {
    return readName(run, lists.shops, 'shop', lists.items, (shopId) => ({ shopId }))
  }
  if (first.startsWith('#')) {
    return readName(run, lists.tags, 'tag', lists.items, (tagId) => ({ tagId }))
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
    ? { kind: 'item', start: typing.start, end: typing.end, itemId: found.id }
    : unread(run, `No item “${typed}”. Pick one, or choose Create …`)
  return { pieces: [piece], typing }
}

/** The name after the marker is its word, with `_` for a space; the words after it are the item. */
function readName(
  run: Word[],
  list: Named[],
  kind: 'category' | 'wallet' | 'person' | 'tag' | 'event' | 'shop',
  items: Named[],
  idOf: (
    id: string,
  ) =>
    | { categoryId: string }
    | { walletId: string }
    | { personId: string }
    | { tagId: string }
    | { eventId: string }
    | { shopId: string },
): ReadRun {
  const marker = run[0]!
  const prefix = kind === 'shop' ? 'shop:' : marker.text[0]!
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
    ? ({ kind, start: marker.start, end: marker.end, ...idOf(found.id) } as Piece)
    : unread([marker], unknown)
  return { pieces: [piece, ...(rest?.pieces ?? [])], typing }
}
