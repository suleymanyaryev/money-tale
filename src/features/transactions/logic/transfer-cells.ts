import { oneWord } from '@/shared/names/one-word'
import type { GridField, ShownInMore } from './cell-value'
import { takeMarked } from './marker-cell'
import { onlyInMore } from './more-words'
import { readNumber, readSlots, wordsOf, type Piece } from './read-pieces'
import { oneCurrencyReason } from './read-transfer'
import {
  readTransferField,
  transferText,
  walletsOf,
  type Transfer,
  type TransferFieldChange,
  type TypedTransferField,
} from './transfer-details'
import type { Wallet } from './wallet'
import { newNamesField } from './typed-name'
import { missingWallet, readWalletName, walletWord } from './wallet-word'

export type TransferCell = TypedTransferField | 'more'

/** The cells of the grid that a transfer's row can edit, each as the field of the transfer it holds. */
export const transferCells: Partial<Record<GridField, TransferCell>> = {
  amount: 'amount out',
  tags: 'tags',
  note: 'note',
  more: 'more',
}

type TextLists = Parameters<typeof transferText>[2] & ShownInMore

export function transferCellText(transfer: Transfer, cell: TransferCell, lists: TextLists) {
  if (cell !== 'more') {
    return transferText(transfer, cell, lists)
  }
  const { out, fee } = transfer
  const { folded = [] } = lists
  const { to, isExchange } = walletsOf(transfer, lists.wallets)
  return [
    walletWord(out.walletId, lists),
    `> $${oneWord(to.name)}`,
    isExchange && `= ${transferText(transfer, 'amount in', lists)}`,
    fee && `fee:${transferText(transfer, 'fee', lists)}`,
    out.date !== lists.enteredDate && `date:${out.date}`,
    folded.includes('tags') && transferText(transfer, 'tags', lists),
    folded.includes('note') && out.note && `; ${out.note}`,
  ]
    .filter(Boolean)
    .join(' ')
}

type ReadLists = Omit<Parameters<typeof readTransferField>[2], 'wallets'> & {
  wallets: Wallet[]
}

type Reading = { ok: true; change: TransferFieldChange } | { ok: false; reason: string }

export function readTransferCell(
  transfer: Transfer,
  cell: TransferCell,
  text: string,
  lists: ReadLists,
): Reading {
  return cell === 'more'
    ? readMore(transfer, text, lists)
    : readTransferField(cell, text, lists, walletsOf(transfer, lists.wallets).to.currency)
}

type Found = { [K in Piece['kind']]?: Extract<Piece, { kind: K }> } & {
  from?: Extract<Piece, { kind: 'wallet' }>
}

/** Read as the quick line reads it, but the name of a wallet as in the More cell of any row. */
function findInMore(
  { from, to }: ReturnType<typeof walletsOf>,
  text: string,
  { folded = [], wallets, rates, today }: ReadLists,
): { found: Found } | { reason: string } {
  const only = onlyInMore([
    'the two wallets',
    folded.includes('tags') && '#',
    '=',
    'fee:',
    'date:',
    folded.includes('note') && ';',
  ])
  // The transfer may keep a wallet that is archived.
  const known = wallets.filter(({ id, archived }) => !archived || id === from.id || id === to.id)
  const { slots } = readSlots(
    text,
    wordsOf(text),
    {
      wallets: known,
      categories: [],
      items: [],
      products: [],
      people: [],
      events: [],
      shops: [],
      tags: [],
      units: [],
    },
    today,
  )
  const pieces = slots
    .flatMap((slot) =>
      'text' in slot
        ? readNumber(slot, {
            currency: from.currency,
            toCurrency: to.currency,
            mainCurrency: rates.main,
            quantity: undefined,
            onTransfer: true,
            onDebt: false,
          })
        : slot,
    )
    .map((piece, at, all): Piece => {
      const { start, end } = piece
      if (text[start] !== '$') {
        return piece
      }
      const own = all[at - 1]?.kind === 'arrow' ? to : from
      const { id, reason } = readWalletName(text.slice(start, end), known, own.id)
      return id === undefined
        ? { kind: 'unreadable', start, end, reason }
        : { kind: 'wallet', start, end, id }
    })
  const allowed = new Set<Piece['kind']>(['arrow', 'wallet', 'amount in', 'fee', 'date'])
  if (folded.includes('note')) {
    allowed.add('note')
  }

  const found: Found = {}
  for (const [at, piece] of pieces.entries()) {
    if (piece.kind === 'unreadable' && /^(?:[$>=]|fee:|date:)/.test(text.slice(piece.start))) {
      return { reason: piece.reason }
    }
    const isFromWallet = piece.kind === 'wallet' && pieces[at - 1]?.kind !== 'arrow'
    const place = isFromWallet ? 'from' : piece.kind
    if (
      !allowed.has(piece.kind) ||
      found[place] !== undefined ||
      (isFromWallet && found.arrow !== undefined)
    ) {
      return { reason: only }
    }
    Object.assign(found, { [place]: piece })
  }
  return { found }
}

/** A missing `fee:` removes the fee, and a missing date keeps the day. */
function readMore(transfer: Transfer, text: string, lists: ReadLists): Reading {
  const sides = walletsOf(transfer, lists.wallets)
  const { folded = [] } = lists
  const words = folded.includes('note') ? text.split(';', 1)[0]! : text
  const tags = folded.includes('tags') ? takeMarked(words, 'tag', lists) : undefined
  if (tags?.reason) {
    return { ok: false, reason: tags.reason }
  }
  const read = findInMore(sides, tags ? `${tags.rest} ${text.slice(words.length)}` : text, lists)
  if ('reason' in read) {
    return { ok: false, reason: read.reason }
  }
  const { from: typedFrom, wallet, fee, date, note, 'amount in': amountIn } = read.found
  if (!wallet) {
    return { ok: false, reason: 'Type > and the wallet it goes to, such as > $home.' }
  }
  const { from, to, isExchange } = sides
  const { currency } = lists.wallets.find(({ id }) => id === wallet.id)!
  const fromWalletId = typedFrom?.id ?? missingWallet(from.id, lists)
  // The database refuses a wallet of another currency, whatever the amount after `=` is.
  const isSameCurrency = currency === to.currency
  if (isSameCurrency && amountIn && !isExchange) {
    return { ok: false, reason: oneCurrencyReason(from.currency) }
  }
  if (isExchange && isSameCurrency && !amountIn?.minor) {
    return { ok: false, reason: 'Add what arrived, such as = 1950.' }
  }
  return {
    ok: true,
    change: {
      ...(fromWalletId && { fromWalletId }),
      toWalletId: wallet.id,
      ...(amountIn && { amountIn: amountIn.minor }),
      fee: fee?.minor ?? null,
      ...(date && { date: date.date }),
      ...(tags && { tagIds: tags.ids, ...newNamesField(tags.newNames) }),
      ...(folded.includes('note') && { note: note?.text ?? '' }),
    },
  }
}
