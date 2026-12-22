import { IntegrityError } from '@/shared/errors/integrity-error'
import { db, powerSync } from './database'
import { assertAllExist, tagLinks } from './links'
import type { WriteTx } from './migrations'
import type { Database } from './schema'
import {
  insertLink,
  insertRow,
  personIdsColumn,
  rateOn,
  readWallet,
  setLinks,
  tagIdsColumn,
  transactionColumns,
} from './transactions'

/** The rows with these ids. One that is of a transfer brings the other rows of it. */
export const wholeTransfersQuery = (ids: string[]) =>
  db
    .selectFrom('transactions')
    .select(transactionColumns)
    .select(personIdsColumn)
    .select(tagIdsColumn)
    .where((eb) =>
      eb.or([
        eb('id', 'in', ids),
        eb(
          'transfer_id',
          'in',
          eb
            .selectFrom('transactions as part')
            .select('part.transfer_id')
            .where('part.id', 'in', ids),
        ),
      ]),
    )
    .orderBy('created_at')

export interface TransferDraft {
  date: string
  fromWalletId: string
  toWalletId: string
  /** Unsigned minor units of the from wallet's currency. */
  amountOut: number
  /** Unsigned minor units of the to wallet's currency. Only an exchange needs it. */
  amountIn?: number | null
  /** What the bank took, in unsigned minor units of the from wallet's currency. */
  fee?: number
  /** A repeated id is stored once. */
  tagIds: string[]
  note: string
}

const feeReason = 'A fee must be above zero.'
const goneReason = 'The transfer no longer exists.'
const sameWalletReason = 'A transfer is between two different wallets.'
const unequalReason = (currency: string) =>
  `Both wallets are in ${currency}, so the two amounts must be equal.`

/** Writes the two halves of a transfer and its fee, which are rows like any other (docs/adr/0002). */
export const addTransfer = (draft: TransferDraft) =>
  powerSync.writeTransaction(async (tx) => {
    if (!draft.date) {
      throw new IntegrityError('A transfer needs a date')
    }
    if (!draft.fromWalletId || !draft.toWalletId) {
      throw new IntegrityError('A transfer needs a wallet on both sides')
    }
    if (!draft.amountOut) {
      throw new IntegrityError('A transfer needs an amount')
    }
    if (draft.fee !== undefined && draft.fee <= 0) {
      throw new IntegrityError(feeReason)
    }
    if (draft.fromWalletId === draft.toWalletId) {
      throw new IntegrityError(sameWalletReason)
    }
    const from = await readWallet(tx, draft.fromWalletId)
    const to = await readWallet(tx, draft.toWalletId)
    const amountIn = draft.amountIn ?? (from.currency === to.currency ? draft.amountOut : 0)
    if (!amountIn) {
      throw new IntegrityError('An exchange needs the amount that arrived')
    }
    if (from.currency === to.currency && amountIn !== draft.amountOut) {
      throw new IntegrityError(unequalReason(from.currency))
    }
    const tagIds = [...new Set(draft.tagIds)]
    await assertAllExist(tx, tagLinks, tagIds)

    const transferId = crypto.randomUUID()
    const now = Date.now()
    const rowOf = (
      wallet: Database['wallets'],
      amount: number,
      place: number,
      { categoryId, note }: { categoryId: string; note: string },
    ) =>
      newRow(tx, {
        transferId,
        date: draft.date,
        wallet,
        amount,
        categoryId,
        note,
        // Inside a day only the time orders the rows, so no two of a transfer share one.
        at: new Date(now + place).toISOString(),
      })
    const ofHalf = { categoryId: 'transfer', note: draft.note }
    const out = await rowOf(from, -draft.amountOut, 0, ofHalf)
    const into = await rowOf(to, amountIn, 1, ofHalf)
    for (const row of [out, into]) {
      await insertRow(tx, row)
      for (const tagId of tagIds) {
        await insertLink(tx, tagLinks, {
          id: crypto.randomUUID(),
          transaction_id: row.id,
          tag_id: tagId,
        })
      }
    }
    if (draft.fee === undefined) {
      return { out, into }
    }
    const fee = await rowOf(from, -draft.fee, 2, { categoryId: 'commission', note: '' })
    await insertRow(tx, fee)
    return { out, into, fee }
  })

export interface TransferChange extends Partial<Omit<TransferDraft, 'amountIn' | 'fee'>> {
  amountIn?: number
  /** None removes it. */
  fee?: number | null
}

/** Changes every row that a value stands in, so the halves and the fee never drift apart. */
export const changeTransfer = (transferId: string, changes: TransferChange) =>
  powerSync.writeTransaction(async (tx) => {
    assertNotEmptied(changes)
    const old = await readTransfer(tx, transferId)
    const fromWalletId = changes.fromWalletId ?? old.out.wallet_id
    const toWalletId = changes.toWalletId ?? old.into.wallet_id
    if (fromWalletId === toWalletId) {
      throw new IntegrityError(sameWalletReason)
    }
    const from = await changedWallet(tx, old.out.wallet_id, fromWalletId)
    const to = await changedWallet(tx, old.into.wallet_id, toWalletId)
    await assertAllExist(tx, tagLinks, changes.tagIds)

    const oneCurrency = from.currency === to.currency
    const amountOut =
      changes.amountOut ?? (oneCurrency && changes.amountIn ? changes.amountIn : -old.out.amount)
    const amountIn = changes.amountIn ?? (oneCurrency ? amountOut : old.into.amount)
    if (amountOut !== amountIn && oneCurrency) {
      throw new IntegrityError(unequalReason(from.currency))
    }

    const { date = old.out.date, note = old.out.note } = changes
    const out = await changeRow(tx, old.out, { date, wallet: from, amount: -amountOut, note })
    const into = await changeRow(tx, old.into, { date, wallet: to, amount: amountIn, note })
    if (changes.tagIds) {
      await setLinks(tx, tagLinks, out.id, changes.tagIds)
      await setLinks(tx, tagLinks, into.id, changes.tagIds)
    }

    const fee = await changeFee(tx, old, { fee: changes.fee, date, wallet: from })
    return { out, into, fee }
  })

function assertNotEmptied(changes: TransferChange) {
  if (changes.date === '') {
    throw new IntegrityError('A transfer needs a date')
  }
  if (changes.fromWalletId === '' || changes.toWalletId === '') {
    throw new IntegrityError('A transfer needs a wallet on both sides')
  }
  if (changes.amountOut === 0 || changes.amountIn === 0) {
    throw new IntegrityError('A transfer needs an amount')
  }
  if (typeof changes.fee === 'number' && changes.fee <= 0) {
    throw new IntegrityError(feeReason)
  }
}

async function changeFee(
  tx: WriteTx,
  old: Awaited<ReturnType<typeof readTransfer>>,
  { fee, date, wallet }: { fee?: number | null; date: string; wallet: Database['wallets'] },
) {
  if (fee === null && old.fee) {
    await tx.execute('DELETE FROM transactions WHERE id = ?', [old.fee.id])
    return
  }
  if (old.fee) {
    const amount = fee ? -fee : old.fee.amount
    return changeRow(tx, old.fee, { date, wallet, amount, note: '' })
  }
  if (!fee) {
    return
  }
  // After both halves, also when they were written this millisecond or by a clock ahead of this one.
  const at = Math.max(Date.now(), Date.parse(old.into.created_at) + 1)
  const row = await newRow(tx, {
    transferId: old.out.transfer_id!,
    date,
    wallet,
    amount: -fee,
    categoryId: 'commission',
    note: '',
    at: new Date(at).toISOString(),
  })
  await insertRow(tx, row)
  return row
}

async function readTransfer(tx: WriteTx, transferId: string) {
  const rows = await tx.getAll<Database['transactions']>(
    'SELECT * FROM transactions WHERE transfer_id = ?',
    [transferId],
  )
  const halves = rows.filter((row) => row.category_id === 'transfer')
  const out = halves.find(({ amount }) => amount < 0)
  const into = halves.find(({ amount }) => amount > 0)
  if (!out || !into) {
    throw new IntegrityError(goneReason)
  }
  return { out, into, fee: rows.find((row) => row.category_id === 'commission') }
}

/** A wallet it already has may be archived. */
async function changedWallet(tx: WriteTx, oldId: string, id: string) {
  const wallet = await readWallet(tx, id, id !== oldId)
  const { currency } = await readWallet(tx, oldId, false)
  if (wallet.currency !== currency) {
    throw new IntegrityError(
      `“${wallet.name}” is in ${wallet.currency}, and the amount is in ${currency}. Delete the transfer and type it again.`,
    )
  }
  return wallet
}

/** A row that stays as it is is not written, so a sync sees nothing change for it. */
async function changeRow(
  tx: WriteTx,
  old: Database['transactions'],
  {
    date,
    wallet,
    amount,
    note,
  }: { date: string; wallet: Database['wallets']; amount: number; note: string },
) {
  const isKept =
    date === old.date && wallet.id === old.wallet_id && amount === old.amount && note === old.note
  if (isKept) {
    return old
  }
  const row: Database['transactions'] = {
    ...old,
    date,
    wallet_id: wallet.id,
    amount,
    note,
    rate: date === old.date ? old.rate : await rateOn(tx, wallet.currency, date),
    updated_at: new Date().toISOString(),
  }
  await tx.execute(
    'UPDATE transactions SET date = ?, wallet_id = ?, amount = ?, note = ?, rate = ?, updated_at = ? WHERE id = ?',
    [row.date, row.wallet_id, row.amount, row.note, row.rate, row.updated_at, row.id],
  )
  return row
}

const newRow = async (
  tx: WriteTx,
  {
    transferId,
    date,
    wallet,
    amount,
    categoryId,
    note,
    at,
  }: {
    transferId: string
    date: string
    wallet: Database['wallets']
    amount: number
    categoryId: string
    note: string
    at: string
  },
): Promise<Database['transactions']> => ({
  id: crypto.randomUUID(),
  date,
  wallet_id: wallet.id,
  amount,
  rate: await rateOn(tx, wallet.currency, date),
  category_id: categoryId,
  item_id: null,
  product_id: null,
  note,
  to_finish: 0,
  created_at: at,
  updated_at: at,
  event_id: null,
  shop_id: null,
  receipt_id: null,
  position: null,
  price_before_discount: null,
  quantity: null,
  unit_id: null,
  size_quantity: null,
  size_unit_id: null,
  period_start: null,
  period_end: null,
  original_amount: null,
  original_currency: null,
  transfer_id: transferId,
})

/** What `deleteTransfer` removed, which `restoreTransfer` puts back. */
interface DeletedTransfer {
  rows: Database['transactions'][]
  tagLinks: Database['transaction_tags'][]
}

export const deleteTransfer = (transferId: string): Promise<DeletedTransfer> =>
  powerSync.writeTransaction(async (tx) => {
    const rows = await tx.getAll<Database['transactions']>(
      'SELECT * FROM transactions WHERE transfer_id = ?',
      [transferId],
    )
    if (rows.length === 0) {
      throw new IntegrityError(goneReason)
    }
    const ofTransfer = 'transaction_id IN (SELECT id FROM transactions WHERE transfer_id = ?)'
    const links = await tx.getAll<Database['transaction_tags']>(
      `SELECT * FROM transaction_tags WHERE ${ofTransfer}`,
      [transferId],
    )
    await tx.execute(`DELETE FROM transaction_tags WHERE ${ofTransfer}`, [transferId])
    await tx.execute('DELETE FROM transactions WHERE transfer_id = ?', [transferId])
    return { rows, tagLinks: links }
  })

/** Refused when a wallet or a tag has gone, or a wallet is archived, since. */
export const restoreTransfer = (deleted: DeletedTransfer) =>
  powerSync.writeTransaction(async (tx) => {
    for (const row of deleted.rows) {
      await readWallet(tx, row.wallet_id)
    }
    await assertAllExist(
      tx,
      tagLinks,
      deleted.tagLinks.map((link) => link.tag_id),
    )
    for (const row of deleted.rows) {
      await insertRow(tx, row)
    }
    for (const link of deleted.tagLinks) {
      await insertLink(tx, tagLinks, link)
    }
  })

/** Missing for an ordinary transaction and for one that has gone. */
export async function transferIdOf(transactionId: string) {
  const row = await powerSync.getOptional<Pick<Database['transactions'], 'transfer_id'>>(
    'SELECT transfer_id FROM transactions WHERE id = ?',
    [transactionId],
  )
  return row?.transfer_id ?? undefined
}
