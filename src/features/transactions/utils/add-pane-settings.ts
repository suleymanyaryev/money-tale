import { listWalletKey, quickLineTextKey, rememberedWalletKey } from '@/db/setting-keys'
import { changeSetting, saveSetting } from '@/db/settings'
import { attempt } from '@/shared/undo/undo-actions'
import { shiftDay } from '../logic/days'
import { showCurrentMonth } from './list-view'

export const dateKey = 'add-pane-date'
const dateFailure = 'Could not change the date'

// The list shows the month of the add pane's date, until the user browses to another one.
export function setDate(date: string) {
  showCurrentMonth()
  return attempt(dateFailure, () => saveSetting(dateKey, date))
}

/** Steps from the stored date, so a key pressed again before the screen has caught up still counts. */
export function stepDate(days: number, today: string) {
  showCurrentMonth()
  return attempt(dateFailure, () => changeSetting(dateKey, (date = today) => shiftDay(date, days)))
}

/** An empty id shows all wallets, and new transactions and receipts stay in the wallet chosen before. */
export function chooseWallet(walletId: string) {
  return attempt('Could not change the wallet', async () => {
    // Both writes are queued at once, so those of a quick second choice come after them.
    await Promise.all([
      walletId && saveSetting(rememberedWalletKey, walletId),
      saveSetting(listWalletKey, walletId),
    ])
  })
}

/** A list of another wallet shows all wallets then, as it would leave out the transactions of this one. */
export const showInList = (walletId: string) =>
  attempt('Could not show all wallets', () =>
    changeSetting(listWalletKey, (shown = '') => (shown === walletId ? shown : '')),
  )

export const setQuickLineText = (text: string) =>
  attempt('Could not keep the typed line', () => saveSetting(quickLineTextKey, text))
