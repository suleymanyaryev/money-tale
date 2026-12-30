import { create } from 'zustand'

/** What the list and the pane beside it show. */
export const useList = create<{
  /** 'YYYY-MM'. Undefined means the month of the add pane's date. */
  month: string | undefined
  /** The transaction whose details the pane shows. Undefined means the add pane. */
  chosen: string | undefined
  /** An edit took the chosen one out of the list, while its details stay open. */
  chosenHasLeft: boolean
  /** The transaction whose row has the keyboard, or had it when the palette took it. */
  focusedRow: string | undefined
  /** The receipt whose row has the keyboard, or had it last. No transaction is chosen then. */
  receiptRow: string | undefined
  /** The receipts the user folded or unfolded, by id. The open one starts unfolded, others folded. */
  unfolded: Record<string, boolean>
  /** The advanced search is open, in the place of the details and the add pane. */
  searchFormOpen: boolean
  /** Phone width: the pane is open over the list. */
  paneOpen: boolean
  /** Below the desktop width: the tab of the photo shows in the place of the grid. */
  photoOpen: boolean
  /** Where the list was when the photo of a scan took its place. */
  placeBeforeScan: { month: string; top: number } | undefined
}>(() => ({
  month: undefined,
  chosen: undefined,
  chosenHasLeft: false,
  focusedRow: undefined,
  receiptRow: undefined,
  unfolded: {},
  searchFormOpen: false,
  paneOpen: false,
  photoOpen: false,
  placeBeforeScan: undefined,
}))
