import { changeReceiptHeader, stepReceiptDate as stepDate } from '@/db/receipts'
import type { CurrencyCode } from '@/shared/money/currencies'
import {
  cellText,
  rejectionKey,
  type CellChange,
  type CellEnd,
  type CellField,
  type GridRow,
} from '../logic/cell-value'
import { shiftDay } from '../logic/days'
import { changesLines, headerRowId } from '../logic/slip'
import { useGrid } from '../stores/grid'
import { useList } from '../stores/list'
import { discountLines } from './discount-lines'
import { keepOrReject, readTyped } from './edit-cell'
import { noteRowsEntered } from './entering-visit'
import { trackHeaderChange } from './header-changes'

type Lists = Parameters<typeof readTyped>[3]

export function editSlip(header: GridRow, field: CellField, end: CellEnd, lists: Lists) {
  const change = keepSlipField(header, field, end, lists)
  trackHeaderChange(change, header, lists.wallets)
  useGrid.setState({ keeping: { row: header, change } })
  return change
}

async function keepSlipField(
  header: GridRow,
  field: CellField,
  { text, create }: CellEnd,
  lists: Lists,
): Promise<CellChange | undefined> {
  if (
    text === cellText(header, field, lists) &&
    useGrid.getState().rejected[rejectionKey(headerRowId, field)] === undefined
  ) {
    return {}
  }
  // A name made for the value before this one takes time, and must not be written after this one.
  const { keeping } = useGrid.getState()
  if (keeping?.row.id === headerRowId) {
    await keeping.change
  }
  const reading = await readTyped(header, field, { text, create }, lists)
  if (!reading) {
    return
  }
  const kept = await keepOrReject(
    headerRowId,
    field,
    () => text,
    () => save(reading.change, lists.currency),
  )
  return kept ? reading.change : undefined
}

async function save(change: CellChange, currency: CurrencyCode) {
  // An emptied discount field only loses what it refused.
  if (change.discount === null) {
    return
  }
  if (change.discount) {
    await discountLines(change.discount, currency)
    noteRowsEntered()
    return
  }
  await changeReceiptHeader(change)
  if (changesLines(change)) {
    noteRowsEntered()
  }
  if (change.date) {
    useList.setState({ month: undefined })
  }
}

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
