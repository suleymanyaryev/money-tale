import { refusalOf } from '@/shared/errors/refusal-of'
import { showMessage } from '@/shared/undo/undo-store'
import { resolveNewNames } from '@/db/new-names'
import { addTransaction, changeTransaction } from '@/db/transactions'
import {
  cellText,
  readCell,
  typedInMore,
  typedName,
  rejectionKey,
  type CellChange,
  type CellEnd,
  type CellField,
  type GridRow,
  type MarkField,
} from '../logic/cell-value'
import type { EmptyRow } from '../logic/grid-rows'
import { blockedOn } from '../logic/quantity-cells'
import { replacedInRow, type KeptField } from '../logic/same-value'
import { createdSentence } from '../logic/typed-name'
import { useEntered } from '../stores/entered'
import { useGrid } from '../stores/grid'
import { createListName } from './create-list-name'
import { noteRowsEntered } from './entering-visit'
import { afterHeaderChanges } from './header-changes'
import { noteKeeping } from './keep-edited-field'
import { changeProposedRow, proposedRow } from './proposal'
import { saveReceiptLine } from './save-receipt-line'
import { withoutKey } from './without-key'

type Lists = Parameters<typeof readCell>[2]
type Edit = [field: CellField, end: CellEnd, lists: Lists]

/**
 * The keeps of each new row. `keeping` holds only the last keep of the whole grid, and a keep of a new
 * row that did not wait for the one before it could save the row a second time.
 */
const newRowKeeps = new Map<string, Promise<unknown>>()

export const keepsOfNewRow = async (rowId: string) => {
  await newRowKeeps.get(rowId)
}

/** What a new row is saved as, once its keeps under way have ended. None if it is not saved. */
export async function savedIdOfNewRow(rowId: string) {
  await keepsOfNewRow(rowId)
  const { empty, swapped } = useEntered.getState()
  return empty[rowId]?.savedAs ?? swapped[rowId]
}

/** A keep that started on a new row may end after the row was swapped. */
export const keptUnder = (rowId: string, field: KeptField) =>
  rejectionKey(useEntered.getState().swapped[rowId] ?? rowId, field)

export function reject(rowId: string, field: KeptField, text: string, reason: string) {
  useGrid.setState(({ rejected }) => ({
    rejected: { ...rejected, [keptUnder(rowId, field)]: { text, reason } },
  }))
}

/** Marks a value that the cell already holds. What was typed there and refused stays. */
export const refuseHeld = (rowId: string, field: CellField, reason: string) =>
  useGrid.setState(({ rejected }) => ({
    rejected: { [rejectionKey(rowId, field)]: { reason }, ...rejected },
  }))

/** Of one row or of all. The next Accept finds again what still holds. */
export const forgetRefusedHeld = (rowId = '') =>
  useGrid.setState(({ rejected }) => ({
    rejected: Object.fromEntries(
      Object.entries(rejected).filter(
        ([key, { text }]) => text !== undefined || !key.startsWith(rowId),
      ),
    ),
  }))

export function forgetRejected(rowId: string, ...fields: KeptField[]) {
  for (const field of fields) {
    useGrid.setState(({ rejected }) => ({
      rejected: withoutKey(rejected, keptUnder(rowId, field)),
    }))
  }
}

/** With what a refused More held when it was typed, as the grid may have columns for that again. */
export function foldedInMore(rowId: string) {
  const { rejected, folded } = useGrid.getState()
  return [...folded, ...(rejected[keptUnder(rowId, 'more')]?.startedFolded ?? [])]
}

export function editStart(row: GridRow, field: CellField, lists: Lists) {
  return (
    useGrid.getState().rejected[rejectionKey(row.id, field)]?.text ?? cellText(row, field, lists)
  )
}

export function editCell(row: GridRow, field: CellField, end: CellEnd, lists: Lists) {
  const change = keepCell(row, field, end, lists)
  if (!row.saved) {
    // An unchanged cell is kept at once, so the keeps before it are still waited for.
    newRowKeeps.set(row.id, Promise.all([newRowKeeps.get(row.id), change]))
  }
  noteKeeping(row, change)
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
  const readFrom = product ? { ...lists, products: [...lists.products, product] } : lists
  const reading = await readTyped(current, field, { text, create }, readFrom)
  if (!reading) {
    return
  }
  const { unitFilled = false } = reading
  const change =
    field === 'more' ? typedInMore(reading.change, row, current, readFrom) : reading.change

  const kept = await keepOrReject(
    row.id,
    field,
    () => text,
    () => {
      if (row.proposed) {
        return fillProposedRow(current, field, change, unitFilled, lists)
      }
      return current.saved
        ? changeTransaction(current.id, { ...change, ...(unitFilled && { unitFilled }) })
        : fillEmptyRow(row, change, unitFilled, lists)
    },
  )
  if (!kept) {
    return
  }
  forgetRejected(row.id, ...replacedInRow(field, change, foldedInMore(row.id)))
  return sayAndMakeNewNames(change)
}

export function sayAndMakeNewNames<T extends CellChange>(change: T) {
  if (change.newNames) {
    showMessage(createdSentence([change]))
  }
  return resolveNewNames(change)
}

/** A unit that "Create unit …" offered is made first. A refused one, or a refused value, stays in the cell. */
export async function readTyped(
  row: GridRow,
  field: CellField,
  { text, create }: CellEnd,
  lists: Lists,
) {
  if (create === 'product') {
    reject(row.id, field, text, 'no product')
    return
  }
  let readFrom = lists
  if (create === 'unit') {
    const blocked = blockedOn(field, row)
    const created = blocked ? { refusal: blocked } : await createTypedUnit(field, text, lists)
    if ('refusal' in created) {
      reject(row.id, field, text, created.refusal)
      return
    }
    readFrom = created
  }
  const reading = readCell(field, text, readFrom, row)
  if (!reading.ok) {
    reject(row.id, field, text, reading.reason)
    return
  }
  return reading
}

/** The text ends with the unit that "Create unit …" offered. */
async function createTypedUnit(field: CellField, text: string, lists: Lists) {
  const name = typedName(field, text, lists)!.text.trim()
  const created = await createListName('unit', name)
  return 'refusal' in created
    ? created
    : { ...lists, units: [...lists.units, { id: created.id, name }] }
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
  if (row.proposed) {
    return proposedRow(row.id) ?? row
  }
  const { empty, swapped } = useEntered.getState()
  const savedAs = empty[row.id]?.savedAs ?? swapped[row.id]
  return {
    ...row,
    // Saving drops a unit and size that have no quantity.
    ...(savedAs && row.quantity === null && { unitId: null, sizeQuantity: null, sizeUnitId: null }),
    ...change,
    ...(savedAs && { id: savedAs, saved: true }),
  }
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
    forgetRejected(row.id, ...replacedInRow(field, {}, foldedInMore(row.id)))
  }
}

export async function keepOrReject(
  rowId: string,
  field: KeptField,
  /** Read once the change is refused, as a step knows its day only then. */
  text: () => string,
  save: () => Promise<unknown>,
) {
  const refusal = await refusalOf(save, 'could not save the change')
  if (refusal === undefined) {
    forgetRejected(rowId, field)
    return true
  }
  reject(rowId, field, text(), refusal)
  return false
}

const keepNewRow = (rowId: string, fields: EmptyRow) =>
  useEntered.setState(({ empty }) => ({ empty: { ...empty, [rowId]: fields } }))

/** The unsaved row `fields`, which shows as `row`, with what was typed. */
function withTyped<T extends EmptyRow>(
  fields: T,
  row: GridRow,
  typed: CellChange,
  unitFilled: boolean,
  lists: Lists,
) {
  const walletId = typed.walletId ?? row.walletId
  const wallet = lists.wallets.find(({ id }) => id === walletId)
  // None when the wallet of the row was deleted since, so what was typed for its currency goes too.
  const currencyBefore = lists.wallets.find(({ id }) => id === row.walletId)?.currency
  return {
    ...fields,
    ...typed,
    ...(typed.unitId !== undefined && { unitFilled }),
    // A rate is of one currency, so it stays with its wallet when the one at the top changes, and
    // goes with a wallet of another currency.
    ...(typed.rate && { walletId }),
    ...(!typed.rate && wallet && wallet.currency !== currencyBefore && { rate: null }),
  }
}

/** Never saves, whatever the row has. */
async function fillProposedRow(
  row: GridRow,
  field: CellField,
  change: CellChange,
  unitFilled: boolean,
  lists: Lists,
) {
  const typed: CellChange = await resolveNewNames(change)
  forgetRefusedHeld(row.id)
  changeProposedRow(
    row.id,
    (fields) => withTyped(fields, row, typed, unitFilled, lists),
    field,
    typed,
    unitFilled,
  )
}

/** The row is saved once it has an amount, and then it is a row like the others. */
async function fillEmptyRow(shown: GridRow, change: CellChange, unitFilled: boolean, lists: Lists) {
  const row = await afterHeaderChanges(shown)
  // A value with a new name is no amount, so the row stays unsaved and the name is made at once.
  const typed: CellChange = await resolveNewNames(change)
  const fields = useEntered.getState().empty[row.id]!
  const filled = withTyped(fields, row, typed, unitFilled, lists)
  if (!filled.amount) {
    keepNewRow(row.id, filled)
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
  keepNewRow(row.id, { ...filled, savedAs: id })
}

export function swapSavedRows(found: { id: string }[]) {
  const { empty } = useEntered.getState()
  const emptyId = Object.keys(empty).find((id) =>
    found.some((row) => row.id === empty[id]!.savedAs),
  )
  if (!emptyId) {
    return
  }
  const { onReceipt } = empty[emptyId]!
  const savedAs = empty[emptyId]!.savedAs!
  useEntered.setState(({ ids, swapped }) => ({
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
