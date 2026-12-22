import { create } from 'zustand'

/**
 * The receipt the user has asked for, until the screen shows it. The live query answers a moment
 * after the key, and a line read before that would take the header, or the lack of one, of before.
 */
export const useReceiptSwitch = create<{
  /** As in the open receipt: null before its first line, undefined for none. */
  to: { id: string | null | undefined } | undefined
  /** Enter was pressed in the meantime. */
  enterWaits: boolean
  /** So was the key for this row. */
  rowWaits: 'empty' | 'repeated' | undefined
}>(() => ({ to: undefined, enterWaits: false, rowWaits: undefined }))
