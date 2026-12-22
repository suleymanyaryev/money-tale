import type { CurrencyCode } from '@/shared/money/currencies'
import { oneWord } from '@/shared/names/one-word'
import type { GridColumn, GridField, GridRow } from './cell-value'
import { readNumber, readSlots, wordsOf, type Piece } from './quick-line'
import { oneCurrencyReason } from './read-transfer'
import {
  readTransferField,
  transferText,
  walletsOf,
  type Transfer,
  type TransferFieldChange,
  type TypedTransferField,
} from './transfer-details'

export type TransferCell = TypedTransferField | 'more'

/** The cells of the grid that a transfer's row can edit, each as the field of the transfer it holds. */
export const transferCells: Partial<Record<GridField, TransferCell>> = {
  amount: 'amount out',
  wallet: 'from',
  tags: 'tags',
  note: 'note',
  more: 'more',
}

/** Those of the row that the keys stop on. */
export const editableColumns = (row: GridRow, columns: GridColumn[]) =>
  row.transfer ? columns.filter(({ field }) => transferCells[field]) : columns

type TextLists = Parameters<typeof transferText>[2] & { batchDate?: string; folded?: boolean }

export function transferCellText(transfer: Transfer, cell: TransferCell, lists: TextLists) {
  if (cell !== 'more') {
    return transferText(transfer, cell, lists)
  }
  const { out, fee } = transfer
  const { to, isExchange } = walletsOf(transfer, lists.wallets)
  return [
    `> $${oneWord(to.name)}`,
    isExchange && `= ${transferText(transfer, 'amount in', lists)}`,
    fee && `fee:${transferText(transfer, 'fee', lists)}`,
    out.date !== lists.batchDate && `date:${out.date}`,
    lists.folded && out.note && `; ${out.note}`,
  ]
    .filter(Boolean)
    .join(' ')
}

type ReadLists = Omit<Parameters<typeof readTransferField>[2], 'wallets'> & {
  wallets: { id: string; name: string; currency: CurrencyCode; archived?: number }[]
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

type Found = { [K in Piece['kind']]?: Extract<Piece, { kind: K }> }

/** Read as the quick line reads it, so the cell and the line never disagree. */
function findInMore(
  { from, to }: ReturnType<typeof walletsOf>,
  text: string,
  { folded, wallets, rates, today }: ReadLists,
): { found: Found } | { reason: string } {
  const only = folded
    ? 'Only > and a wallet, =, fee:, date: and ; go in More.'
    : 'Only > and a wallet, =, fee: and date: go in More.'
  const { slots } = readSlots(
    text,
    wordsOf(text),
    {
      // The transfer may keep a wallet that is archived.
      wallets: [to, ...wallets.filter(({ archived }) => !archived)],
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
  const pieces = slots.flatMap((slot) =>
    'text' in slot
      ? readNumber(slot, {
          currency: from.currency,
          toCurrency: to.currency,
          mainCurrency: rates.main,
          quantity: undefined,
          onTransfer: true,
        })
      : slot,
  )
  const allowed = new Set<Piece['kind']>(['arrow', 'wallet', 'amount in', 'fee', 'date'])
  if (folded) {
    allowed.add('note')
  }

  const found: Found = {}
  for (const [at, piece] of pieces.entries()) {
    if (piece.kind === 'unreadable' && /^(?:[$>=]|fee:|date:)/.test(text.slice(piece.start))) {
      return { reason: piece.reason }
    }
    const isFromWallet = piece.kind === 'wallet' && pieces[at - 1]?.kind !== 'arrow'
    if (isFromWallet || !allowed.has(piece.kind) || found[piece.kind] !== undefined) {
      return { reason: only }
    }
    Object.assign(found, { [piece.kind]: piece })
  }
  return { found }
}

/** A missing `fee:` removes the fee, and a missing date keeps the day. */
function readMore(transfer: Transfer, text: string, lists: ReadLists): Reading {
  const sides = walletsOf(transfer, lists.wallets)
  const read = findInMore(sides, text, lists)
  if ('reason' in read) {
    return { ok: false, reason: read.reason }
  }
  const { wallet, fee, date, note, 'amount in': amountIn } = read.found
  if (!wallet) {
    return { ok: false, reason: 'Type > and the wallet it goes to, such as > $home.' }
  }
  const { from, to, isExchange } = sides
  const { currency } = lists.wallets.find(({ id }) => id === wallet.id)!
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
      toWalletId: wallet.id,
      ...(amountIn && { amountIn: amountIn.minor }),
      fee: fee?.minor ?? null,
      ...(date && { date: date.date }),
      ...(lists.folded && { note: note?.text ?? '' }),
    },
  }
}
