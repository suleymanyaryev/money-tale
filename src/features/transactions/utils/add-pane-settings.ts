import { quickLineTextKey, rememberedWalletKey } from '@/db/setting-keys'
import { changeSetting, saveSetting } from '@/db/settings'
import { shiftDay } from '../logic/days'
import { useList } from '../stores/list'

export const dateKey = 'add-pane-date'

// The list shows the month of the add pane's date, until the user browses to another one.
export function setDate(date: string) {
  useList.setState({ month: undefined })
  return saveSetting(dateKey, date)
}

/** Steps from the stored date, so a key pressed again before the screen has caught up still counts. */
export function stepDate(days: number, today: string) {
  useList.setState({ month: undefined })
  return changeSetting(dateKey, (date = today) => shiftDay(date, days))
}

export const setWalletId = (walletId: string) => saveSetting(rememberedWalletKey, walletId)
export const setQuickLineText = (text: string) => saveSetting(quickLineTextKey, text)
