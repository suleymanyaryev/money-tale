import { calendarDate } from '@/shared/date/calendar-date'
import type { CurrencyCode } from '@/shared/money/currencies'
import { parseAmount } from '@/shared/money/money'
import { dateOf } from './days'

type Piece =
  | { kind: 'amount'; start: number; end: number; minor: number }
  | { kind: 'category'; start: number; end: number; categoryId: string }
  | { kind: 'wallet'; start: number; end: number; walletId: string }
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
  note: string
  toFinish: boolean
}

/** What the line says so far, and where each value comes from. */
interface ReadFields {
  currency: CurrencyCode
  /** Minor units of the currency. Missing until an amount is typed. */
  amount?: number
  categoryId: string | null
  walletId: string
  walletSource: 'typed' | 'top'
  date: string
  dateSource: 'typed' | 'top'
  /** Missing when no note is typed. */
  note?: string
  toFinish: boolean
  toFinishSource?: 'typed' | 'no category'
}

export interface QuickLineReading {
  pieces: Piece[]
  /** Missing only when the wallet at the top is missing. */
  fields?: ReadFields
  /** Present only when every piece is readable and there is an amount. */
  draft?: TransactionLine
  /** Why Enter saves nothing. */
  cannotSave?: string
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

const amountWord = /^\d+(?:[.,]\d+)?(?:\+\d+(?:[.,]\d+)?)*$/
const quantityWord = /^x\d/i
const discountWord = /^-\d+%$/
const markers = '/$;@#^*!>'
const itemsNext = 'Items come next. Bare text cannot be read yet.'
const dayHelp = 'Type a real day, such as date:12-18 or date:2026-12-18.'

const laterPieces: { is: (word: string) => boolean; reason: string }[] = [
  { is: (word) => word.startsWith('@'), reason: 'People come in milestone 5.' },
  { is: (word) => word.startsWith('#'), reason: 'Tags come in milestone 5.' },
  { is: (word) => word.startsWith('^'), reason: 'Events come in milestone 5.' },
  { is: (word) => word.startsWith('shop:'), reason: 'Shops come in milestone 5.' },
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
  amount: 'amount',
  category: 'category',
  wallet: 'wallet',
  finish: '? mark',
  date: 'date',
}

export function readQuickLine({
  text,
  categories,
  wallets,
  date,
  walletId,
  today,
}: QuickLineInput): QuickLineReading {
  const topCurrency = wallets.find((wallet) => wallet.id === walletId)?.currency
  if (!topCurrency) {
    return { pieces: [], cannotSave: 'Choose a wallet' }
  }

  const words = [...text.matchAll(/\S+/g)].map((match): Word => ({
    text: match[0],
    start: match.index,
    end: match.index + match[0].length,
  }))
  // An amount is read last, because it takes its decimals from the wallet, wherever that is typed.
  const slots: (Piece[] | Word)[] = []
  for (let i = 0; i < words.length;) {
    const word = words[i]!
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
      slots.push(readRun(run, categories, wallets))
      i += run.length
    }
  }

  const typedWallet = slots
    .flat()
    .find(
      (slot): slot is Extract<Piece, { kind: 'wallet' }> =>
        'kind' in slot && slot.kind === 'wallet',
    )
  const currency =
    wallets.find((wallet) => wallet.id === typedWallet?.walletId)?.currency ?? topCurrency
  const seen = new Set<Piece['kind']>()
  const pieces = slots
    .flatMap((slot) => ('text' in slot ? [readAmount(slot, currency)] : slot))
    .map((piece): Piece => {
      const label = oneOf[piece.kind]
      if (!label) {
        return piece
      }
      if (seen.has(piece.kind)) {
        return {
          kind: 'unreadable',
          start: piece.start,
          end: piece.end,
          reason: `A line has one ${label}.`,
        }
      }
      seen.add(piece.kind)
      return piece
    })

  const amount = first(pieces, 'amount')
  const category = first(pieces, 'category')
  const wallet = first(pieces, 'wallet')
  const typedDate = first(pieces, 'date')
  const note = first(pieces, 'note')
  const typedFinish = first(pieces, 'finish')
  const noCategory = category ? undefined : ('no category' as const)
  const fields: ReadFields = {
    currency,
    amount: amount?.minor,
    categoryId: category?.categoryId ?? null,
    walletId: wallet?.walletId ?? walletId,
    walletSource: wallet ? 'typed' : 'top',
    date: typedDate?.date ?? date,
    dateSource: typedDate ? 'typed' : 'top',
    note: note?.text,
    toFinish: Boolean(typedFinish) || !category,
    toFinishSource: typedFinish ? 'typed' : noCategory,
  }

  const problem = pieces.find((piece) => piece.kind === 'unreadable')
  if (problem) {
    return { pieces, fields, cannotSave: problem.reason }
  }
  if (fields.amount === undefined) {
    return { pieces, fields, cannotSave: 'Add an amount' }
  }
  const draft = {
    date: fields.date,
    walletId: fields.walletId,
    amount: fields.amount,
    categoryId: fields.categoryId,
    note: fields.note ?? '',
    toFinish: fields.toFinish,
  }
  return { pieces, fields, draft }
}

const first = <K extends Piece['kind']>(pieces: Piece[], kind: K) =>
  pieces.find((piece): piece is Extract<Piece, { kind: K }> => piece.kind === kind)

function readAmount(word: Word, currency: CurrencyCode): Piece {
  const { start, end } = word

  // Each part is parsed on its own and the minor units are added, so no decimal number is summed.
  let minor = 0
  for (const part of word.text.split('+')) {
    const parsed = parseAmount(part, currency)
    if (!parsed.ok) {
      return { kind: 'unreadable', start, end, reason: parsed.reason }
    }
    minor += parsed.minor
  }
  return { kind: 'amount', start, end, minor }
}

function readNote(text: string, start: number): Piece {
  const note = text.slice(start + 1).trim()
  return { kind: 'note', start, end: text.trimEnd().length, text: note }
}

const isRealDay = (date: string) => calendarDate(dateOf(date)) === date

function readDate(word: Word, today: string): Piece {
  const { start, end } = word
  const typed = word.text.slice('date:'.length)
  const short = /^\d{2}-\d{2}$/.test(typed)
  // Back as far as the last 29 February.
  const thisYear = Number(today.slice(0, 4))
  const candidates = short
    ? Array.from({ length: 8 }, (_, back) => `${thisYear - back}-${typed}`)
    : [typed]
  const date = candidates.find((day) => isRealDay(day) && (!short || day <= today))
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

function readRun(run: Word[], categories: Named[], wallets: Named[]): Piece[] {
  const first = run[0]!.text
  const start = run[0]!.start
  const end = run.at(-1)!.end
  const later = laterPieces.find(({ is }) => is(first))
  if (later) {
    return [{ kind: 'unreadable', start, end, reason: later.reason }]
  }
  if (first.startsWith('/')) {
    return readName(run, categories, 'category', (categoryId) => ({ categoryId }))
  }
  if (first.startsWith('$')) {
    return readName(run, wallets, 'wallet', (walletId) => ({ walletId }))
  }
  const unknownField = /^\w+:/.exec(first)
  const reason = unknownField ? `“${unknownField[0]}” is not a field.` : itemsNext
  return [{ kind: 'unreadable', start, end, reason }]
}

const unread = (run: Word[], reason: string): Piece => ({
  kind: 'unreadable',
  start: run[0]!.start,
  end: run.at(-1)!.end,
  reason,
})

/** The longest known name wins; what follows it is unread. */
function readName(
  run: Word[],
  list: Named[],
  kind: 'category' | 'wallet',
  idOf: (id: string) => { categoryId: string } | { walletId: string },
): Piece[] {
  const start = run[0]!.start
  const names = run
    .map((word, index) => ({ ...word, text: index === 0 ? word.text.slice(1) : word.text }))
    .filter((word) => word.text)
  const marker = kind === 'category' ? '/' : '$'
  if (names.length === 0) {
    return [unread(run, `Type a ${kind} name after ${marker}.`)]
  }

  for (let count = names.length; count > 0; count--) {
    const wanted = names
      .slice(0, count)
      .map((word) => word.text)
      .join(' ')
      .toLowerCase()
    const found = list.find((candidate) => candidate.name.toLowerCase() === wanted)
    if (found) {
      const known = { kind, start, end: names[count - 1]!.end, ...idOf(found.id) } as Piece
      return count < names.length ? [known, unread(names.slice(count), itemsNext)] : [known]
    }
  }

  const typed = names.map((word) => word.text).join(' ')
  const reason =
    kind === 'category'
      ? `No category “${typed}”. Categories are added on the Categories page.`
      : `No wallet “${typed}”.`
  return [unread(run, reason)]
}
