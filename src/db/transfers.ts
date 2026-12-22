import { IntegrityError } from '@/shared/errors/integrity-error'
import { powerSync } from './database'
import { assertAllExist, tagLinks } from './links'
import type { Database } from './schema'
import { insertLink, insertRow, rateOn, readWallet } from './transactions'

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
      throw new IntegrityError('A fee must be above zero.')
    }
    if (draft.fromWalletId === draft.toWalletId) {
      throw new IntegrityError('A transfer is between two different wallets.')
    }
    const from = await readWallet(tx, draft.fromWalletId)
    const to = await readWallet(tx, draft.toWalletId)
    const amountIn = draft.amountIn ?? (from.currency === to.currency ? draft.amountOut : 0)
    if (!amountIn) {
      throw new IntegrityError('An exchange needs the amount that arrived')
    }
    if (from.currency === to.currency && amountIn !== draft.amountOut) {
      throw new IntegrityError(
        `Both wallets are in ${from.currency}, so the two amounts must be equal.`,
      )
    }
    const tagIds = [...new Set(draft.tagIds)]
    await assertAllExist(tx, tagLinks, tagIds)

    const transferId = crypto.randomUUID()
    const now = Date.now()
    const rowOf = async (
      wallet: Database['wallets'],
      amount: number,
      place: number,
      { categoryId, note }: { categoryId: string; note: string },
    ): Promise<Database['transactions']> => {
      // Inside a day only the time orders the rows, so no two of a transfer share one.
      const at = new Date(now + place).toISOString()
      return {
        id: crypto.randomUUID(),
        date: draft.date,
        wallet_id: wallet.id,
        amount,
        rate: await rateOn(tx, wallet.currency, draft.date),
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
      }
    }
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
