import { create } from 'zustand'
import type { CellChange } from '../logic/cell-value'
import type { LineValues } from '../logic/grid-rows'

/** A change of the open receipt's header. */
export interface HeaderChange {
  key: symbol
  /** Set once it is stored. */
  change?: CellChange
  /** The header before it and the change, or nothing if it was refused or no line takes it. */
  done: Promise<{ old: LineValues; change: CellChange } | undefined>
}

/**
 * What the user has asked of the open receipt, until the screen shows it. The live query answers a
 * moment after the key, and a line read before that would take the header, or the lack of one, of
 * before.
 */
export const useReceiptSwitch = create<{
  /** The receipt asked for. As in the open receipt: null before its first line, undefined for none. */
  to: { id: string | null | undefined } | undefined
  header: HeaderChange[]
  /** Enter was pressed in the meantime. */
  enterWaits: boolean
  /** So was the key for this row. */
  rowWaits: 'empty' | 'repeated' | undefined
  /** So were the keys that step the date, by this many days together. */
  daysWait: number
}>(() => ({ to: undefined, header: [], enterWaits: false, rowWaits: undefined, daysWait: 0 }))

type State = ReturnType<typeof useReceiptSwitch.getState>

/** A line has to wait. A step of the date that waits itself goes before it. */
export const isUnsettled = ({ to, header, daysWait }: State) =>
  to !== undefined || header.length > 0 || daysWait !== 0
