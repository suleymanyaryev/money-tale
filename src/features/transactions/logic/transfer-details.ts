import { transferCategory } from '@/shared/category/built-in-categories'
import type { NewName } from '@/shared/names/new-name'
import { oneWord } from '@/shared/names/one-word'
import type { CurrencyCode } from '@/shared/money/currencies'
import { editableAmount, formatAmount } from '@/shared/money/money'
import { signedAmount, unsignedAmount } from '@/shared/money/amount-text'
import { readCell, type CellField } from './cell-value'
import type { ListedTransaction } from './day-cards'
import { detailDate, linked } from './details'
import { transferRate, transferRateText } from './transfer-rate'
import { tagsText } from './marker-text'
import type { Wallet } from './wallet'

/** The stored rows of one transfer. */
export interface Transfer {
  /** The half that left the from wallet. */
  out: ListedTransaction
  /** The half that came into the to wallet. */
  into: ListedTransaction
  fee?: ListedTransaction
}

export function transferOf(rows: ListedTransaction[]): Transfer {
  const halves = rows.filter(({ categoryId }) => categoryId === transferCategory.id)
  return {
    out: halves.find(({ amount }) => amount < 0)!,
    into: halves.find(({ amount }) => amount > 0)!,
    fee: rows.find(({ categoryId }) => categoryId !== transferCategory.id),
  }
}

/** `transfer rate` is worked out and never typed, unlike the `rate` of an ordinary transaction. */
export const transferFields = [
  'from',
  'to',
  'amount out',
  'amount in',
  'transfer rate',
  'fee',
  'tags',
  'date',
  'note',
] as const
export type TransferField = (typeof transferFields)[number]
export type TypedTransferField = Exclude<TransferField, 'transfer rate'>

/** The field of an ordinary transaction that is typed in the same way. */
export const typedAs: Record<TypedTransferField, CellField> = {
  from: 'wallet',
  to: 'wallet',
  'amount out': 'amount',
  'amount in': 'amount',
  fee: 'amount',
  tags: 'tags',
  date: 'date',
  note: 'note',
}

interface Lists {
  wallets: Wallet[]
  tags: { id: string; name: string }[]
}

/** The wallets of the two halves. A fee is of the from wallet. */
export function walletsOf({ out, into }: Transfer, wallets: Wallet[]) {
  const from = wallets.find(({ id }) => id === out.walletId)!
  const to = wallets.find(({ id }) => id === into.walletId)!
  return { from, to, isExchange: from.currency !== to.currency }
}

export function transferText(
  transfer: Transfer,
  field: TypedTransferField,
  { wallets, tags }: Lists,
) {
  const { out, into, fee } = transfer
  const { from, to } = walletsOf(transfer, wallets)
  switch (field) {
    case 'from': {
      return from.name
    }
    case 'to': {
      return to.name
    }
    case 'amount out': {
      return editableAmount(-out.amount, from.currency)
    }
    case 'amount in': {
      return editableAmount(into.amount, to.currency)
    }
    case 'fee': {
      return fee ? editableAmount(-fee.amount, from.currency) : ''
    }
    case 'tags': {
      return tagsText(out.tagIds, tags)
    }
    case 'date': {
      return out.date
    }
    case 'note': {
      return out.note
    }
  }
}

export function shownTransferValue(
  transfer: Transfer,
  field: TransferField,
  { mainCurrency, ...lists }: Lists & { mainCurrency: CurrencyCode },
) {
  const { out, into, fee } = transfer
  const { from, to } = walletsOf(transfer, lists.wallets)
  switch (field) {
    case 'amount out': {
      return unsignedAmount(out.amount, from.currency)
    }
    case 'amount in': {
      return unsignedAmount(into.amount, to.currency)
    }
    case 'transfer rate': {
      return transferRateText(
        transferRate(
          { currency: from.currency, amount: -out.amount },
          { currency: to.currency, amount: into.amount },
          mainCurrency,
        ),
      )
    }
    case 'fee': {
      return fee ? unsignedAmount(fee.amount, from.currency) : ''
    }
    case 'date': {
      return detailDate(out.date)
    }
    case 'from':
    case 'to':
    case 'tags':
    case 'note': {
      return transferText(transfer, field, lists)
    }
  }
}

export function transferStoredAs(transfer: Transfer, field: TransferField, wallets: Wallet[]) {
  const { out, into, fee } = transfer
  const { from, to, isExchange } = walletsOf(transfer, wallets)
  switch (field) {
    case 'from': {
      return `lost ${unsignedAmount(out.amount, from.currency)}`
    }
    case 'to': {
      return `gained ${unsignedAmount(into.amount, to.currency)}`
    }
    case 'amount out': {
      return isExchange
        ? signedAmount(out.amount, from.currency)
        : `${formatAmount(out.amount, from.currency)} and ${signedAmount(into.amount, to.currency)}`
    }
    case 'amount in': {
      return signedAmount(into.amount, to.currency)
    }
    case 'transfer rate': {
      return 'worked out, not kept'
    }
    case 'fee': {
      return fee ? `${signedAmount(fee.amount, from.currency)}, Commission` : 'none'
    }
    case 'tags': {
      return linked(out.tagIds.length)
    }
    case 'date': {
      return out.date
    }
    case 'note': {
      return out.note ? `kept as typed, ${out.note.length} characters` : 'none'
    }
  }
}

export interface TransferFieldChange {
  fromWalletId?: string
  toWalletId?: string
  amountOut?: number
  amountIn?: number
  /** None removes it. */
  fee?: number | null
  tagIds?: string[]
  date?: string
  note?: string
  /** New tags, which are made with the change. */
  newNames?: NewName[]
}

/** The lists are for the from wallet, whose currency only the amount in is not in. */
export function readTransferField(
  field: TypedTransferField,
  text: string,
  lists: Parameters<typeof readCell>[2],
  toCurrency: CurrencyCode,
): { ok: true; change: TransferFieldChange } | { ok: false; reason: string } {
  if (field === 'fee' && !text.trim()) {
    return { ok: true, change: { fee: null } }
  }
  const currency = field === 'amount in' ? toCurrency : lists.currency
  const reading = readCell(typedAs[field], text, { ...lists, currency })
  if (!reading.ok) {
    return reading
  }
  const { walletId, amount, tagIds, date, note, newNames } = reading.change
  const changes: Record<TypedTransferField, TransferFieldChange> = {
    from: { fromWalletId: walletId },
    to: { toWalletId: walletId },
    'amount out': { amountOut: amount },
    'amount in': { amountIn: amount },
    fee: { fee: amount },
    tags: { tagIds, newNames },
    date: { date },
    note: { note },
  }
  return { ok: true, change: changes[field] }
}

export function transferAsQuickLine(transfer: Transfer, lists: Lists) {
  const { from, to, isExchange } = walletsOf(transfer, lists.wallets)
  const { out, fee } = transfer
  const text = (field: TypedTransferField) => transferText(transfer, field, lists)
  return [
    `$${oneWord(from.name)} > $${oneWord(to.name)}`,
    text('amount out'),
    isExchange && `= ${text('amount in')}`,
    fee && `fee:${text('fee')}`,
    text('tags'),
    // The whole date, because a short one reads as the latest such day, which may be another year.
    `date:${out.date}`,
    out.note && `; ${out.note}`,
  ]
    .filter(Boolean)
    .join(' ')
}
