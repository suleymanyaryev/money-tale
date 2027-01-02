// PROTOTYPE. Random saves and undos through the app's own write code.
import { IntegrityError } from '@/shared/errors/integrity-error'
import { deleteCategory, mergeCategory, restoreCategory, saveCategory } from '../categories'
import { addItem, deleteItem, mergeItem, restoreItem } from '../items'
import { changeMany, deleteMany, restoreMany, undoChangeMany } from '../many-transactions'
import { addPerson, deletePerson, restorePerson } from '../people'
import { addProduct, restoreProduct, deleteProduct, saveProduct } from '../products'
import { addReceiptLine, changeReceiptHeader, closeReceipt, continueReceipt, startReceipt, takeOutOfReceipt, undoTakeOut } from '../receipts'
import { addShop, deleteShop, mergeShop, restoreShop, saveShop } from '../shops'
import { addTag, deleteTag, mergeTag, restoreTag, saveTag } from '../tags'
import { addTransaction, changeTransaction, undoAdd } from '../transactions'
import { addTransfer, changeTransfer } from '../transfers'
import { deleteWallet, restoreWallet, saveWallet } from '../wallets'
import type { Device } from './sim-device'

export function randomFrom(seed: number) {
  let s = (seed * 2_654_435_761) % 2_147_483_647 || 1
  const next = () => (s = (s * 48_271) % 2_147_483_647) / 2_147_483_647
  for (let i = 0; i < 5; i++) next()
  return next
}

type Undo = () => Promise<unknown>
export const counts: Record<string, number> = {}

export function editor(random: () => number) {
  const undos = new Map<Device, Undo[]>()
  const below = (n: number) => Math.floor(random() * n)
  const chance = (p: number) => random() < p
  let names = 0

  return async function edit(d: Device) {
    d.use()
    const ids = (sql: string) => d.rows<{ id: string }>(sql).map((r) => r.id)
    const pick = (list: string[]) => (list.length ? list[below(list.length)]! : null)
    const some = (table: string) => pick(ids(`SELECT id FROM ${table} ORDER BY id`))
    const maybe = (table: string, p = 0.4) => (chance(p) ? some(table) : null)
    const list = (id: string | null) => (id ? [id] : [])
    const name = (kind: string) => `${kind} ${++names}`
    const day = () => `2026-${String(1 + below(12)).padStart(2, '0')}-${String(1 + below(28)).padStart(2, '0')}`
    const expense = () => pick(ids("SELECT id FROM categories WHERE kind = 'expense' ORDER BY id LIMIT 6"))!
    const wallet = () => some('wallets')!
    const line = () => pick(ids('SELECT id FROM transactions WHERE transfer_id IS NULL ORDER BY id'))
    const stack = undos.get(d) ?? []
    undos.set(d, stack)
    const undo = (u: Undo) => stack.push(u)

    const draft = () => ({
      date: day(), walletId: wallet(), amount: 1 + below(9999), categoryId: expense(),
      itemId: maybe('items'), productId: maybe('products', 0.2), personIds: list(maybe('people')),
      eventId: null, shopId: maybe('shops'), tagIds: list(maybe('tags')), note: name('note'), toFinish: false,
    })
    const actions: Record<string, [number, () => Promise<unknown>]> = {
      addTransaction: [5, async () => { const row = await addTransaction(draft()); undo(() => undoAdd(row)) }],
      addDebt: [1, () => addTransaction({ ...draft(), categoryId: 'debt', direction: 'out', itemId: null, productId: null, shopId: null, personIds: list(some('people')) })],
      change: [6, async () => {
        const id = line(); if (!id) return
        const d1 = draft()
        const field = (['date', 'walletId', 'amount', 'categoryId', 'itemId', 'productId', 'personIds', 'shopId', 'tagIds', 'note'] as const)[below(10)]!
        await changeTransaction(id, { [field]: d1[field] })
      }],
      changeMany: [2, async () => {
        const chosen = [...new Set([line(), line(), line()].filter((x) => x !== null))]
        const r = await changeMany(chosen, { addTagId: some('tags') ?? undefined })
        if (r.changed.length) undo(() => undoChangeMany(r.changed))
      }],
      deleteMany: [3, async () => {
        const id = some('transactions'); if (!id) return
        const gone = await deleteMany([...new Set([id, ...list(chance(0.3) ? line() : null)])])
        undo(() => restoreMany(gone))
      }],
      addTransfer: [2, () => addTransfer({ date: day(), fromWalletId: wallet(), toWalletId: wallet(), amountOut: 1 + below(9999), amountIn: 1 + below(9999), fee: chance(0.5) ? 5 : undefined, tagIds: list(maybe('tags')), note: '' })],
      changeTransfer: [4, async () => {
        const [t] = d.rows<{ t: string }>(`SELECT DISTINCT transfer_id AS t FROM transactions WHERE transfer_id IS NOT NULL ORDER BY 1 LIMIT 1 OFFSET ${below(3)}`); if (!t) return
        await changeTransfer(t.t, [{ amountOut: 1 + below(9999) }, { amountIn: 1 + below(9999) }, { fromWalletId: wallet() }, { toWalletId: wallet() }, { fee: chance(0.5) ? null : 1 + below(50) }, { date: day() }, { note: name('note') }][below(7)]!)
      }],
      startReceipt: [1, () => startReceipt({ date: day(), walletId: wallet(), shopId: maybe('shops'), eventId: null, personIds: list(maybe('people')), tagIds: list(maybe('tags')), note: '', printedTotal: null })],
      addLine: [4, () => addReceiptLine(draft())],
      changeHeader: [2, () => changeReceiptHeader([{ date: day() }, { shopId: some('shops') }, { note: name('note') }, { tagIds: list(some('tags')) }][below(4)]!)],
      continueReceipt: [1, async () => { const id = some('receipts'); if (id) await continueReceipt(id) }],
      closeReceipt: [0.5, () => closeReceipt()],
      takeOut: [1, async () => { const id = pick(ids('SELECT id FROM transactions WHERE receipt_id IS NOT NULL ORDER BY id')); if (id) { const t = await takeOutOfReceipt(id); undo(() => undoTakeOut(t)) } }],
      addNamed: [3, async () => { await [() => addTag(name('tag')), () => addShop(name('shop')), () => addPerson(name('person')), () => addItem(name('item')), () => saveWallet({ name: name('wallet'), currency: chance(0.7) ? 'TMT' : 'USD', openingBalance: 0 }), () => saveCategory({ name: name('category'), kind: 'expense', parentId: null, icon: 'apple', color: 'green' } as never)][below(6)]!() }],
      addProduct: [1, async () => { const itemId = some('items'); if (itemId) await addProduct({ name: name('product'), itemId } as never) }],
      moveProduct: [1, async () => { const id = some('products'); const itemId = some('items'); if (id && itemId) await saveProduct(id, { itemId } as never) }],
      rename: [1, async () => { const t = some('tags'); const s = some('shops'); if (chance(0.5) && t) await saveTag({ id: t, name: name('tag') }); else if (s) await saveShop({ id: s, name: name('shop') }) }],
      deleteNamed: [4, async () => {
        const kinds = [['tags', deleteTag, restoreTag], ['shops', deleteShop, restoreShop], ['people', deletePerson, restorePerson], ['items', deleteItem, restoreItem], ['wallets', deleteWallet, restoreWallet], ['products', deleteProduct, restoreProduct], ['categories', deleteCategory, restoreCategory]] as const
        const [table, remove, restore] = kinds[below(kinds.length)]!
        if (table === 'wallets' && ids('SELECT id FROM wallets').length < 4) return
        const id = some(table); if (!id) return
        const row = await remove(id); undo(() => (restore as (r: unknown) => Promise<unknown>)(row))
      }],
      merge: [2, async () => {
        const kinds = [['tags', mergeTag, restoreTag], ['shops', mergeShop, restoreShop], ['items', mergeItem, restoreItem], ['categories', mergeCategory, restoreCategory]] as const
        const [table, merge, restore] = kinds[below(kinds.length)]!
        const a = some(table); const b = some(table); if (!a || !b) return
        const { row, move } = await merge(a, b); undo(() => (restore as (r: unknown, m: unknown) => Promise<unknown>)(row, move))
      }],
      undo: [6, async () => { await stack.pop()?.() }],
    }
    let at = random() * Object.values(actions).reduce((s, [w]) => s + w, 0)
    const [what, [, act]] = Object.entries(actions).find(([, [w]]) => (at -= w) < 0) ?? Object.entries(actions)[0]!
    try {
      await act()
      counts[what] = (counts[what] ?? 0) + 1
    } catch (error) {
      // FINDING: undoing a deletion fails like this when a merge has brought the row back already.
      // The write rolls back. Counted, so that the run goes on.
      if (what === 'undo' && /UNIQUE constraint failed/.test(String(error))) {
        counts['undo of a row that is back already'] = (counts['undo of a row that is back already'] ?? 0) + 1
        return
      }
      // FINDING: a receipt closed for lack of lines is remembered with its id (`formerId`). When a
      // merge brings that receipt back, the next line tries to make it again.
      if (what === 'addLine' && /UNIQUE constraint failed: ps_data_local__local_receipts/.test(String(error))) {
        counts['line for a receipt that is back already'] = (counts['line for a receipt that is back already'] ?? 0) + 1
        return
      }
      // FINDING: the app's code throws like this when a line arrived before its receipt, which only
      // batches out of order do.
      if (/reading 'date'/.test(String(error))) {
        counts['line whose receipt has not arrived'] = (counts['line whose receipt has not arrived'] ?? 0) + 1
        return
      }
      if (!(error instanceof IntegrityError)) throw Object.assign(error as Error, { action: what })
      counts.refused = (counts.refused ?? 0) + 1
    }
  }
}
