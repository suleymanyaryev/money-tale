import { saveSetting } from '@/db/settings'

export const dateKey = 'add-pane-date'
export const walletKey = 'add-pane-wallet'
export const textKey = 'quick-line-text'

export const setDate = (date: string) => saveSetting(dateKey, date)
export const setWalletId = (walletId: string) => saveSetting(walletKey, walletId)
export const setQuickLineText = (text: string) => saveSetting(textKey, text)
