import type { CurrencyCode } from '@/shared/money/currencies'
import { parseAmount } from '@/shared/money/money'

type Piece =
  | { kind: 'amount'; start: number; end: number; minor: number }
  | { kind: 'category'; start: number; end: number; categoryId: string }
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

export interface QuickLineReading {
  pieces: Piece[]
  /** Present only when every piece is readable and there is an amount. */
  draft?: TransactionLine
  /** Why Enter saves nothing. */
  cannotSave?: string
}

interface QuickLineInput {
  text: string
  /** The active ones. */
  categories: { id: string; name: string }[]
  wallets: { id: string; currency: CurrencyCode }[]
  /** The add pane's day and wallet, which a line uses unless it says otherwise. */
  date: string
  walletId: string
}

interface Word {
  text: string
  start: number
  end: number
}

const amountWord = /^\d+(?:[.,]\d+)?(?:\+\d+(?:[.,]\d+)?)*$/
const markers = '/$;@#^'
const notReadYet = 'Only an amount and /category can be read so far.'

export function readQuickLine({
  text,
  categories,
  wallets,
  date,
  walletId,
}: QuickLineInput): QuickLineReading {
  const currency = wallets.find((wallet) => wallet.id === walletId)?.currency
  if (!currency) {
    return { pieces: [], cannotSave: 'Choose a wallet' }
  }

  const words = [...text.matchAll(/\S+/g)].map((match): Word => ({
    text: match[0],
    start: match.index,
    end: match.index + match[0].length,
  }))
  const pieces: Piece[] = []
  for (let i = 0; i < words.length;) {
    const word = words[i]!
    if (amountWord.test(word.text)) {
      const hasAmount = pieces.some((piece) => piece.kind === 'amount')
      pieces.push(readAmount(word, currency, hasAmount))
      i++
    } else {
      const run = nameRun(words, i)
      pieces.push(...(word.text.startsWith('/') ? readCategory(run, categories) : [unread(run)]))
      i += run.length
    }
  }

  const problem = pieces.find((piece) => piece.kind === 'unreadable')
  const amount = pieces.find((piece) => piece.kind === 'amount')
  const category = pieces.find((piece) => piece.kind === 'category')
  if (problem) {
    return { pieces, cannotSave: problem.reason }
  }
  if (!amount) {
    return { pieces, cannotSave: 'Add an amount' }
  }
  const draft = {
    date,
    walletId,
    amount: amount.minor,
    categoryId: category?.categoryId ?? null,
    note: '',
    toFinish: false,
  }
  return { pieces, draft }
}

function readAmount(word: Word, currency: CurrencyCode, hasAmount: boolean): Piece {
  const { start, end } = word
  if (hasAmount) {
    return { kind: 'unreadable', start, end, reason: 'A line has one amount.' }
  }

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

const endsName = (word: string) =>
  amountWord.test(word) || word === '?' || markers.includes(word[0]!) || /^\w+:/.test(word)

/** A name runs until the next marker or number. */
function nameRun(words: Word[], from: number) {
  let next = from + 1
  while (next < words.length && !endsName(words[next]!.text)) {
    next++
  }
  return words.slice(from, next)
}

const unread = (run: Word[]): Piece => ({
  kind: 'unreadable',
  start: run[0]!.start,
  end: run.at(-1)!.end,
  reason: notReadYet,
})

/** The longest known name wins; what follows it is unread. */
function readCategory(run: Word[], categories: { id: string; name: string }[]): Piece[] {
  const start = run[0]!.start
  const end = run.at(-1)!.end
  const names = run
    .map((word, index) => ({ ...word, text: index === 0 ? word.text.slice(1) : word.text }))
    .filter((word) => word.text)
  if (names.length === 0) {
    return [{ kind: 'unreadable', start, end, reason: 'Type a category name after /.' }]
  }

  for (let count = names.length; count > 0; count--) {
    const wanted = names
      .slice(0, count)
      .map((word) => word.text)
      .join(' ')
      .toLowerCase()
    const category = categories.find((candidate) => candidate.name.toLowerCase() === wanted)
    if (category) {
      const known: Piece = {
        kind: 'category',
        start,
        end: names[count - 1]!.end,
        categoryId: category.id,
      }
      return count < names.length ? [known, unread(names.slice(count))] : [known]
    }
  }

  const typed = names.map((word) => word.text).join(' ')
  return [
    {
      kind: 'unreadable',
      start,
      end,
      reason: `No category “${typed}”. Categories are added on the Categories page.`,
    },
  ]
}
