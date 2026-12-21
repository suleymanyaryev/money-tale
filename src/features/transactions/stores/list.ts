import { create } from 'zustand'

/** What the list and the pane beside it show. */
export const useList = create<{
  /** Undefined means all wallets. */
  walletId: string | undefined
  /** 'YYYY-MM'. Undefined means the month of the add pane's date. */
  month: string | undefined
  /** The transaction whose details the pane shows. Undefined means the add pane. */
  chosen: string | undefined
  /** Phone width: the pane is open over the list. */
  paneOpen: boolean
}>(() => ({ walletId: undefined, month: undefined, chosen: undefined, paneOpen: false }))
