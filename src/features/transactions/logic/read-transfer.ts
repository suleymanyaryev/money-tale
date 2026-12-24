import type { CurrencyCode } from '@/shared/money/currencies'
import { convertMinor, divideMinor } from '@/shared/money/money'
import type { NewName } from '@/shared/names/new-name'
import { transferRate, type TransferRate } from './transfer-rate'
import { meantAs } from './meant-as'
import { newNamesOf, type Piece, type TypingName } from './read-pieces'
import { newNamesField } from './typed-name'

export interface TransferLine {
  kind: 'transfer'
  date: string
  fromWalletId: string
  toWalletId: string
  /** Unsigned minor units of the from wallet's currency. */
  amountOut: number
  /** Unsigned minor units of the to wallet's currency, for an exchange. */
  amountIn: number | null
  /** Of an exchange, only for the offer to make it current: the transfer does not store it. */
  typedRate?: number
  /** In the from wallet's currency too. */
  fee?: number
  tagIds: string[]
  note: string
  /** As on a transaction line. Only tags can be new here. */
  newNames?: NewName[]
}

export interface TransferFields {
  /** Of the from wallet. */
  currency: CurrencyCode
  fromWalletId?: string
  toWalletId?: string
  amountOut?: number
  /** Of the to wallet. Missing until it is typed. */
  toCurrency?: CurrencyCode
  /** Of an exchange, as typed after `=` or worked out from the rate. */
  amountIn?: number
  /** Of an exchange, as typed or worked out from the two amounts. */
  transferRate?: TransferRate
  /** The amount in is worked out when the rate is typed, and typed when the rate is worked out. */
  rateSource?: 'typed' | 'worked out'
  fee?: number
  tagIds: string[]
  date: string
  dateSource: 'typed' | 'top'
  /** Missing when no note is typed. */
  note?: string
}

const allowed = new Set<Piece['kind']>([
  'wallet',
  'arrow',
  'amount',
  'amount in',
  'rate',
  'fee',
  'tag',
  'dropped tag',
  'date',
  'note',
  'unreadable',
])

interface TransferReading {
  pieces: Piece[]
  typing: TypingName | undefined
  transferFields: TransferFields
  /** Present only when every piece is readable and nothing is missing. */
  transferDraft?: TransferLine
  cannotSave?: string
  warnings: string[]
}

export const oneCurrencyReason = (currency: CurrencyCode) =>
  `Both wallets are in ${currency}, so what leaves is what arrives.`

export function readTransfer({
  text,
  pieces: typed,
  typing,
  arrow,
  nouns,
  tags,
  currency,
  toCurrency,
  mainCurrency,
  date,
  onReceipt,
}: {
  text: string
  pieces: Piece[]
  typing: TypingName | undefined
  /** Where `>` stands. */
  arrow: number
  nouns: Partial<Record<Piece['kind'], string>>
  tags: { ids: string[]; warnings: string[] }
  currency: CurrencyCode
  /** Of the to wallet, when it is typed. */
  toCurrency: CurrencyCode | undefined
  mainCurrency: CurrencyCode
  /** The date at the top. */
  date: string
  onReceipt: boolean
}): TransferReading {
  const wallets = typed.filter((piece) => piece.kind === 'wallet')
  const from = wallets.find(({ start }) => start < arrow)
  const to = wallets.find(({ start }) => start > arrow)
  // One that cannot be read has its own reason.
  const namesWallet = (isOnSide: (piece: Piece) => boolean) =>
    typed.some((piece) => isOnSide(piece) && text[piece.start] === '$')

  const isExchange = from !== undefined && toCurrency !== undefined && toCurrency !== currency
  const hasMain = currency === mainCurrency || toCurrency === mainCurrency

  function reasonAgainstExchange(kind: 'amount in' | 'rate') {
    if (!from || !to || from.id === to.id) {
      return
    }
    if (!isExchange) {
      return oneCurrencyReason(currency)
    }
    if (kind === 'amount in') {
      return
    }
    if (typed.some((piece) => piece.kind === 'amount in')) {
      return 'A transfer has = or rate:, not both. The rate is worked out from the two amounts.'
    }
    return hasMain
      ? undefined
      : `Neither wallet is in ${mainCurrency}. Type what arrived instead, such as = 1950.`
  }

  function reasonAgainst(piece: Piece) {
    if (piece.kind === 'arrow') {
      if (onReceipt) {
        return 'A receipt holds only what was bought. Close it to type a transfer.'
      }
      if (!namesWallet(({ start }) => start < arrow)) {
        return 'Type $ and a wallet before >, such as $cash > $home 520.'
      }
      return namesWallet(({ start }) => start > arrow)
        ? undefined
        : 'Type $ and a wallet after >, such as $cash > $home 520.'
    }
    if (piece.kind === 'wallet' && piece.start > arrow && piece.id === from?.id) {
      return 'A transfer is between two different wallets.'
    }
    if (piece.kind === 'amount in' || piece.kind === 'rate') {
      return reasonAgainstExchange(piece.kind)
    }
    // An amount may be worked out from a price per unit.
    if (piece.kind === 'unreadable' || piece.kind === 'amount') {
      const meant = meantAs(text.slice(piece.start, piece.end))
      return meant && meant !== 'rate' && meant !== 'fee'
        ? `A transfer has no ${meant}.`
        : undefined
    }
    return allowed.has(piece.kind)
      ? undefined
      : `A transfer has no ${nouns[piece.kind] ?? 'person'}.`
  }

  const pieces = typed.map((piece): Piece => {
    const reason = reasonAgainst(piece)
    return reason ? { kind: 'unreadable', start: piece.start, end: piece.end, reason } : piece
  })
  const typedDate = pieces.find((piece) => piece.kind === 'date')
  const amountOut = pieces.find((piece) => piece.kind === 'amount')?.minor
  const fee = pieces.find((piece) => piece.kind === 'fee')?.minor
  const transferFields: TransferFields = {
    currency,
    fromWalletId: from?.id,
    toWalletId: to?.id,
    amountOut,
    toCurrency,
    ...(isExchange && readExchange(pieces, { amountOut, currency, toCurrency, mainCurrency })),
    fee,
    tagIds: tags.ids,
    date: typedDate?.date ?? date,
    dateSource: typedDate ? 'typed' : 'top',
    note: pieces.find((piece) => piece.kind === 'note')?.text,
  }
  const reading = {
    pieces,
    // A name of any other list is refused, so none is suggested or made for it.
    typing: typing?.list === 'wallet' || typing?.list === 'tag' ? typing : undefined,
    transferFields,
    warnings: tags.warnings,
  }
  const { amountIn, note = '' } = transferFields
  const problem = pieces.find((piece) => piece.kind === 'unreadable')
  if (problem || !from || !to) {
    return { ...reading, cannotSave: problem?.reason }
  }
  if (amountOut === undefined) {
    return { ...reading, cannotSave: 'Add an amount' }
  }
  if (isExchange && !amountIn) {
    const needed = 'Add what arrived, such as = 1950'
    return {
      ...reading,
      cannotSave: hasMain ? `${needed}, or the rate, such as rate:19.5` : needed,
    }
  }
  return {
    ...reading,
    transferDraft: {
      kind: 'transfer',
      date: transferFields.date,
      fromWalletId: from.id,
      toWalletId: to.id,
      amountOut,
      amountIn: amountIn ?? null,
      typedRate: pieces.find((piece) => piece.kind === 'rate')?.rate,
      fee,
      tagIds: tags.ids,
      note,
      ...newNamesField(newNamesOf(pieces)),
    },
  }
}

function readExchange(
  pieces: Piece[],
  {
    amountOut,
    currency,
    toCurrency,
    mainCurrency,
  }: {
    amountOut: number | undefined
    currency: CurrencyCode
    toCurrency: CurrencyCode
    mainCurrency: CurrencyCode
  },
): Pick<TransferFields, 'amountIn' | 'transferRate' | 'rateSource'> {
  const typedIn = pieces.find((piece) => piece.kind === 'amount in')?.minor
  if (typedIn !== undefined) {
    return {
      amountIn: typedIn,
      rateSource: 'worked out',
      transferRate:
        amountOut && typedIn
          ? transferRate(
              { currency, amount: amountOut },
              { currency: toCurrency, amount: typedIn },
              mainCurrency,
            )
          : undefined,
    }
  }
  const rate = pieces.find((piece) => piece.kind === 'rate')?.rate
  if (rate === undefined) {
    return {}
  }
  const intoMain = toCurrency === mainCurrency
  const convert = intoMain ? convertMinor : divideMinor
  return {
    amountIn: amountOut && convert(amountOut, rate),
    rateSource: 'typed',
    transferRate: { of: intoMain ? currency : toCurrency, in: mainCurrency, rate },
  }
}
