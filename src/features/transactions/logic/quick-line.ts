import type { TypedCategory } from './category-by-name'
import { debtCategory } from '@/shared/category/built-in-categories'
import type { CurrencyCode } from '@/shared/money/currencies'
import type { Named } from '@/shared/names/named'
import type { LastUsed } from './filled-by-name'
import { readOrdinaryLine, type OrdinaryFields, type TransactionLine } from './read-ordinary-line'
import {
  first,
  keepOnce,
  readNumber,
  readSlots,
  repeats,
  wordsOf,
  type Piece,
  type Product,
  type ReceiptValues,
  type TypingName,
} from './read-pieces'
import { readTransfer, type TransferFields, type TransferLine } from './read-transfer'
import type { Wallet } from './wallet'

export interface QuickLineReading {
  pieces: Piece[]
  typing?: TypingName
  /** Of an ordinary line. Missing on a transfer line, and when the wallet at the top is missing. */
  fields?: OrdinaryFields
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

interface QuickLineInput extends LastUsed {
  text: string
  /** The active ones. */
  categories: (TypedCategory & { kind: 'expense' | 'income' | null })[]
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

  return readOrdinaryLine({
    text,
    pieces: once,
    typing: typedLast,
    onDebt,
    currency,
    categories,
    products,
    units,
    lastUsed: { lastCategories, lastProductCategories, lastUnits },
    date,
    topWallet,
    receipt,
  })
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
        : { kind: 'unreadable', start, end, reason: `a line has one ${label}` }
    }
    earlier.set(label, piece)
    return piece
  })
}
