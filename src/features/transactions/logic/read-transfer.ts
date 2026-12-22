import type { CurrencyCode } from '@/shared/money/currencies'
import type { Piece, QuickLineReading } from './quick-line'

export interface TransferLine {
  date: string
  fromWalletId: string
  toWalletId: string
  /** Unsigned minor units of the from wallet's currency. */
  amountOut: number
  tagIds: string[]
  note: string
}

/** What the line says so far. */
export interface TransferFields {
  /** Of the from wallet. */
  currency: CurrencyCode
  fromWalletId?: string
  toWalletId?: string
  amountOut?: number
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
  'tag',
  'dropped tag',
  'date',
  'note',
  'unreadable',
])

export function readTransfer({
  text,
  pieces: typed,
  arrow,
  nouns,
  tags,
  currency,
  date,
  onReceipt,
}: {
  text: string
  pieces: Piece[]
  /** Where `>` stands. */
  arrow: number
  nouns: Partial<Record<Piece['kind'], string>>
  tags: { ids: string[]; warnings: string[] }
  currency: CurrencyCode
  /** The date at the top. */
  date: string
  onReceipt: boolean
}): Omit<QuickLineReading, 'typing'> {
  const wallets = typed.filter((piece) => piece.kind === 'wallet')
  const from = wallets.find(({ start }) => start < arrow)
  const to = wallets.find(({ start }) => start > arrow)
  // One that cannot be read has its own reason.
  const namesWallet = (isOnSide: (piece: Piece) => boolean) =>
    typed.some((piece) => isOnSide(piece) && text[piece.start] === '$')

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
    return allowed.has(piece.kind)
      ? undefined
      : `A transfer has no ${nouns[piece.kind] ?? 'person'}.`
  }

  const pieces = typed.map((piece): Piece => {
    const reason = reasonAgainst(piece)
    return reason ? { kind: 'unreadable', start: piece.start, end: piece.end, reason } : piece
  })
  const typedDate = pieces.find((piece) => piece.kind === 'date')
  const transferFields: TransferFields = {
    currency,
    fromWalletId: from?.id,
    toWalletId: to?.id,
    amountOut: pieces.find((piece) => piece.kind === 'amount')?.minor,
    tagIds: tags.ids,
    date: typedDate?.date ?? date,
    dateSource: typedDate ? 'typed' : 'top',
    note: pieces.find((piece) => piece.kind === 'note')?.text,
  }
  const reading = { pieces, transferFields, warnings: tags.warnings }
  const { amountOut, note = '' } = transferFields
  const problem = pieces.find((piece) => piece.kind === 'unreadable')
  if (problem || !from || !to) {
    return { ...reading, cannotSave: problem?.reason }
  }
  if (amountOut === undefined) {
    return { ...reading, cannotSave: 'Add an amount' }
  }
  return {
    ...reading,
    transferDraft: {
      date: transferFields.date,
      fromWalletId: from.id,
      toWalletId: to.id,
      amountOut,
      tagIds: tags.ids,
      note,
    },
  }
}
