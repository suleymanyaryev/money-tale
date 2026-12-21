import { IntegrityError } from '@/shared/errors/integrity-error'
import { addTransaction, changeTransaction } from '@/db/transactions'
import {
  cellText,
  readCell,
  rejectionKey,
  type CellChange,
  type CellField,
  type GridRow,
} from '../logic/cell-value'
import { useBatch } from '../stores/batch'
import { useGrid } from '../stores/grid'
import { createName } from './create-name'
import { withoutKey } from './without-key'

type Lists = Parameters<typeof readCell>[2]

type KeptField = CellField | 'finish'

function reject(rowId: string, field: KeptField, text: string, reason: string) {
  useGrid.setState(({ rejected }) => ({
    rejected: { ...rejected, [rejectionKey(rowId, field)]: { text, reason } },
  }))
}

function keep(rowId: string, field: KeptField) {
  useGrid.setState(({ rejected }) => ({
    rejected: withoutKey(rejected, rejectionKey(rowId, field)),
  }))
}

export function editStart(row: GridRow, field: CellField, lists: Lists) {
  return (
    useGrid.getState().rejected[rejectionKey(row.id, field)]?.text ?? cellText(row, field, lists)
  )
}

/**
 * Keeps what was typed in a cell, unless it is what the cell holds. A value that cannot be read, or that the database refuses, is
 * not kept: it stays in the cell, marked with its reason. `create` makes the item first.
 */
export async function editCell(
  row: GridRow,
  field: CellField,
  text: string,
  lists: Lists,
  create = false,
) {
  if (
    text === cellText(row, field, lists) &&
    useGrid.getState().rejected[rejectionKey(row.id, field)] === undefined
  ) {
    return
  }
  let change: CellChange
  if (create) {
    const created = await createName('item', text.trim())
    if ('refusal' in created) {
      reject(row.id, field, text, created.refusal)
      return
    }
    change = { itemId: created.id }
  } else {
    const reading = readCell(field, text, lists)
    if (!reading.ok) {
      reject(row.id, field, text, reading.reason)
      return
    }
    change = reading.change
  }

  await keepOrReject(row.id, field, text, () =>
    row.saved ? changeTransaction(row.id, change) : fillEmptyRow(row, change),
  )
}

/** "To finish" is a yes or no, so it is switched and not typed. */
export async function switchFinish(row: GridRow) {
  await keepOrReject(row.id, 'finish', row.toFinish ? 'no' : 'yes', () =>
    changeTransaction(row.id, { toFinish: !row.toFinish }),
  )
}

async function keepOrReject(
  rowId: string,
  field: KeptField,
  text: string,
  save: () => Promise<unknown>,
) {
  try {
    await save()
    keep(rowId, field)
  } catch (error) {
    if (error instanceof IntegrityError) {
      reject(rowId, field, text, error.message)
    } else {
      console.error('Could not save the change', error)
      reject(rowId, field, text, 'Could not save the change.')
    }
  }
}

/** The row is saved once it has an amount, and then it is a row like the others. */
async function fillEmptyRow(row: GridRow, change: CellChange) {
  const filled = { ...useBatch.getState().empty[row.id]!, ...change }
  if (!filled.amount) {
    useBatch.setState(({ empty }) => ({ empty: { ...empty, [row.id]: filled } }))
    return
  }

  const { id } = await addTransaction({
    date: filled.date ?? row.date,
    walletId: filled.walletId ?? row.walletId,
    amount: filled.amount,
    categoryId: filled.categoryId,
    itemId: filled.itemId,
    personIds: [],
    eventId: null,
    shopId: null,
    tagIds: [],
    note: filled.note,
    toFinish: filled.toFinish ?? false,
  })
  useBatch.setState(({ ids, empty }) => ({
    ids: ids.map((found) => (found === row.id ? id : found)),
    empty: withoutKey(empty, row.id),
  }))
  useGrid.setState(({ selected }) => ({
    selected: selected?.rowId === row.id ? { ...selected, rowId: id } : selected,
  }))
}
