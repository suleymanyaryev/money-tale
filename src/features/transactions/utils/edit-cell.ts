import { IntegrityError } from '@/shared/errors/integrity-error'
import { changeReceiptHeader, stepReceiptDate as stepDate } from '@/db/receipts'
import { addTransaction, changeTransaction } from '@/db/transactions'
import {
  cellText,
  readCell,
  typedName,
  rejectionKey,
  type CellChange,
  type CellEnd,
  type CellField,
  type GridRow,
  type MarkField,
} from '../logic/cell-value'
import { shiftDay } from '../logic/days'
import { blockedOn } from '../logic/quantity-cells'
import { changesLines, headerRowId } from '../logic/slip'
import type { CreatableList } from '../logic/suggestions'
import type { TransferField } from '../logic/transfer-details'
import { useBatch } from '../stores/batch'
import { useGrid } from '../stores/grid'
import { useList } from '../stores/list'
import { createListName } from './create-list-name'
import { discountLines } from './discount-lines'
import { noteRowsEntered } from './entering-visit'
import { afterHeaderChanges, trackHeaderChange } from './header-changes'
import { saveReceiptLine } from './save-receipt-line'
import { withoutKey } from './without-key'

type Lists = Parameters<typeof readCell>[2]
type Edit = [field: CellField, end: CellEnd, lists: Lists]

const listOf = {
  item: 'items',
  person: 'people',
  tag: 'tags',
  event: 'events',
  shop: 'shops',
  unit: 'units',
} as const

type KeptField = CellField | MarkField | TransferField

/**
 * The keeps of each new row. `keeping` holds only the last keep of the whole grid, and a keep of a new
 * row that did not wait for the one before it could save the row a second time.
 */
const newRowKeeps = new Map<string, Promise<unknown>>()

/** A keep that started on a new row may end after the row was swapped. */
const keptUnder = (rowId: string, field: KeptField) =>
  rejectionKey(useBatch.getState().swapped[rowId] ?? rowId, field)

export function reject(rowId: string, field: KeptField, text: string, reason: string) {
  useGrid.setState(({ rejected }) => ({
    rejected: { ...rejected, [keptUnder(rowId, field)]: { text, reason } },
  }))
}

export function forgetRejected(rowId: string, field: KeptField) {
  useGrid.setState(({ rejected }) => ({
    rejected: withoutKey(rejected, keptUnder(rowId, field)),
  }))
}

export function editStart(row: GridRow, field: CellField, lists: Lists) {
  return (
    useGrid.getState().rejected[rejectionKey(row.id, field)]?.text ?? cellText(row, field, lists)
  )
}

export function editCell(row: GridRow, field: CellField, end: CellEnd, lists: Lists) {
  const change = keepCell(row, field, end, lists)
  // The slip's header is not saved either, but it is no row that a keep could add twice.
  if (row.id === headerRowId) {
    trackHeaderChange(change, row, lists.wallets)
  } else if (!row.saved) {
    // An unchanged cell is kept at once, so the keeps before it are still waited for.
    newRowKeeps.set(row.id, Promise.all([newRowKeeps.get(row.id), change]))
  }
  useGrid.setState({ keeping: { row, change } })
  return change
}

/**
 * Keeps what was typed in a cell, unless it is what the cell holds. A value that cannot be read, or
 * that the database refuses, is not kept: it stays in the cell, marked with its reason.
 */
async function keepCell(
  row: GridRow,
  ...[field, { text, create, product }, lists]: Edit
): Promise<CellChange | undefined> {
  if (
    text === cellText(row, field, lists) &&
    useGrid.getState().rejected[rejectionKey(row.id, field)] === undefined
  ) {
    return {}
  }
  const current = await afterLastEdit(row)
  let readFrom = product ? { ...lists, products: [...lists.products, product] } : lists
  if (create) {
    const blocked = blockedOn(field, current)
    if (blocked) {
      reject(row.id, field, text, blocked)
      return
    }
    const created = await createTypedName(field, text, create, lists)
    if ('refusal' in created) {
      reject(row.id, field, text, created.refusal)
      return
    }
    readFrom = created
  }
  const reading = readCell(field, text, readFrom, current)
  if (!reading.ok) {
    reject(row.id, field, text, reading.reason)
    return
  }
  const { change, unitFilled = false } = reading

  const kept = await keepOrReject(
    row.id,
    field,
    () => text,
    () => save(current.saved ? current : row, change, unitFilled, lists),
  )
  if (!kept) {
    return
  }
  clearReplaced(row.id, change)
  forgetRefusedMore(row.id, field)
  return change
}

/**
 * The text ends with the name that "Create …" offered, which is made before the text is read. Gives
 * the lists with it.
 */
export async function createTypedName(
  field: CellField,
  text: string,
  create: CreatableList,
  lists: Lists,
): Promise<Lists | { refusal: string }> {
  const name = typedName(field, text, lists)!.text.trim()
  const created = await createListName(create, name)
  if ('refusal' in created) {
    return created
  }
  const key = listOf[create]
  return { ...lists, [key]: [...lists[key], { id: created.id, name }] }
}

/**
 * The screen may not show the last value kept in the row yet, which a unit, size or price needs. Nor
 * may it show that a new row is saved, and then the edit is of the saved transaction.
 */
async function afterLastEdit(row: GridRow): Promise<GridRow> {
  const { keeping } = useGrid.getState()
  // Taken before any wait, after which it would hold this keep too.
  const newRowKeep = newRowKeeps.get(row.id)
  const change = keeping?.row.id === row.id ? await keeping.change : undefined
  await newRowKeep
  const { empty, swapped } = useBatch.getState()
  const savedAs = empty[row.id]?.savedAs ?? swapped[row.id]
  return {
    ...row,
    // Saving drops a unit and size that have no quantity.
    ...(savedAs && row.quantity === null && { unitId: null, sizeQuantity: null, sizeUnitId: null }),
    ...change,
    ...(savedAs && { id: savedAs, saved: true }),
  }
}

/** One cell can set what another one shows, so what that one had refused no longer hides it. */
function clearReplaced(rowId: string, change: CellChange) {
  const replaced: CellField[] = [
    ...(change.amount === undefined ? [] : (['amount', 'per unit'] as const)),
    ...(change.categoryId === undefined ? [] : (['category'] as const)),
    ...(change.quantity === undefined ? [] : (['qty', 'quantity'] as const)),
    ...(change.unitId === undefined ? [] : (['unit'] as const)),
    ...(change.sizeUnitId === undefined ? [] : (['size'] as const)),
    ...(change.eventId === undefined ? [] : (['event'] as const)),
    ...(change.note === undefined ? [] : (['note'] as const)),
  ]
  for (const field of replaced) {
    forgetRejected(rowId, field)
  }
}

const alwaysInMore = new Set<KeptField>([
  'date',
  'shop',
  'before discount',
  'period',
  'original amount',
  'refund',
  'rate',
  'finish',
])

/** The refused text still has the old value of the field, or lacks it, and would put that back once corrected. */
function forgetRefusedMore(rowId: string, field: KeptField) {
  const isFoldedIn = field === 'event' || field === 'note'
  if (alwaysInMore.has(field) || (isFoldedIn && useGrid.getState().folded)) {
    forgetRejected(rowId, 'more')
  }
}

async function save(row: GridRow, change: CellChange, unitFilled: boolean, lists: Lists) {
  if (change.discount) {
    await discountLines(change.discount, lists.currency)
    noteRowsEntered()
    return
  }
  // An emptied discount field only loses what it refused.
  if (change.discount === null) {
    return
  }
  if (row.id === headerRowId) {
    await changeReceiptHeader(change)
    if (changesLines(change)) {
      noteRowsEntered()
    }
    if (change.date) {
      useList.setState({ month: undefined })
    }
    return
  }
  await (row.saved
    ? changeTransaction(row.id, { ...change, ...(unitFilled && { unitFilled }) })
    : fillEmptyRow(row, change, unitFilled, lists))
}

/** A refused step leaves the day it stepped to in the slip's date field. */
export async function stepReceiptDate(days: number) {
  const step = async () => {
    let date = ''
    const kept = await keepOrReject(
      headerRowId,
      'date',
      () => date,
      async () => {
        await stepDate((from) => (date = shiftDay(from, days)))
        noteRowsEntered()
        useList.setState({ month: undefined })
      },
    )
    return kept ? { date } : undefined
  }
  const change = step()
  trackHeaderChange(change)
  await change
}

export async function switchMark(row: GridRow, field: MarkField) {
  const isOn = field === 'refund' ? row.refund : row.toFinish
  const isKept = await keepOrReject(
    row.id,
    field,
    () => (isOn ? 'no' : 'yes'),
    () => changeTransaction(row.id, field === 'refund' ? { refund: !isOn } : { toFinish: !isOn }),
  )
  if (isKept) {
    forgetRefusedMore(row.id, field)
  }
}

export async function keepOrReject(
  rowId: string,
  field: KeptField,
  /** Read once the change is refused, as a step knows its day only then. */
  text: () => string,
  save: () => Promise<unknown>,
) {
  try {
    await save()
    forgetRejected(rowId, field)
    return true
  } catch (error) {
    if (error instanceof IntegrityError) {
      reject(rowId, field, text(), error.message)
    } else {
      console.error('Could not save the change', error)
      reject(rowId, field, text(), 'Could not save the change.')
    }
    return false
  }
}

/** The row is saved once it has an amount, and then it is a row like the others. */
async function fillEmptyRow(shown: GridRow, change: CellChange, unitFilled: boolean, lists: Lists) {
  const row = await afterHeaderChanges(shown)
  const walletId = change.walletId ?? row.walletId
  const wallet = lists.wallets.find(({ id }) => id === walletId)
  // None when the wallet of the row was deleted since, so what was typed for its currency goes too.
  const currencyBefore = lists.wallets.find(({ id }) => id === row.walletId)?.currency
  const filled = {
    ...useBatch.getState().empty[row.id]!,
    ...change,
    ...(change.unitId !== undefined && { unitFilled }),
    // A rate is of one currency, so it stays with its wallet when the one at the top changes, and
    // goes with a wallet of another currency.
    ...(change.rate && { walletId: row.walletId }),
    ...(wallet && wallet.currency !== currencyBefore && { rate: null }),
  }
  if (!filled.amount) {
    useBatch.setState(({ empty }) => ({ empty: { ...empty, [row.id]: filled } }))
    return
  }

  const add = filled.onReceipt ? saveReceiptLine : addTransaction
  const { id } = await add({
    date: filled.date ?? row.date,
    walletId: filled.walletId ?? row.walletId,
    amount: filled.amount,
    categoryId: filled.categoryId,
    itemId: filled.itemId,
    productId: filled.productId,
    personIds: filled.personIds ?? row.personIds,
    eventId: filled.eventId === undefined ? row.eventId : filled.eventId,
    shopId: filled.shopId ?? null,
    tagIds: filled.tagIds ?? row.tagIds,
    note: filled.note,
    toFinish: filled.toFinish ?? false,
    priceBeforeDiscount: filled.priceBeforeDiscount ?? null,
    periodStart: filled.periodStart ?? null,
    periodEnd: filled.periodEnd ?? null,
    originalAmount: filled.originalAmount ?? null,
    originalCurrency: filled.originalCurrency ?? null,
    refund: filled.refund ?? false,
    rate: filled.rate ?? null,
    ...(filled.quantity && {
      quantity: filled.quantity,
      unitId: filled.unitId,
      unitFilled: filled.unitFilled,
      sizeQuantity: filled.sizeQuantity,
      sizeUnitId: filled.sizeUnitId,
    }),
  })
  noteRowsEntered()
  // Swapped only once the live query has the saved row, so the row and its focus never leave the grid.
  useBatch.setState(({ empty }) => ({ empty: { ...empty, [row.id]: { ...filled, savedAs: id } } }))
}

export function swapSavedRows(found: { id: string }[]) {
  const { empty } = useBatch.getState()
  const emptyId = Object.keys(empty).find((id) =>
    found.some((row) => row.id === empty[id]!.savedAs),
  )
  if (!emptyId) {
    return
  }
  const { onReceipt } = empty[emptyId]!
  const savedAs = empty[emptyId]!.savedAs!
  useBatch.setState(({ ids, swapped }) => ({
    // A line of the receipt is read from the database, and is no single row once that closes.
    ids: onReceipt
      ? ids.filter((id) => id !== emptyId)
      : ids.map((id) => (id === emptyId ? savedAs : id)),
    empty: withoutKey(empty, emptyId),
    swapped: { ...swapped, [emptyId]: savedAs },
  }))
  const [before, after] = [rejectionKey(emptyId, ''), rejectionKey(savedAs, '')]
  useGrid.setState(({ selected, rejected }) => ({
    selected: selected?.rowId === emptyId ? { ...selected, rowId: savedAs } : selected,
    rejected: Object.fromEntries(
      Object.entries(rejected).map(([key, refused]) => [key.replace(before, () => after), refused]),
    ),
  }))
}
