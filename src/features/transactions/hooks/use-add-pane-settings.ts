import { listWalletKey, quickLineTextKey, rememberedWalletKey } from '@/db/setting-keys'
import { settingQuery } from '@/db/settings'
import { useLiveQuery } from '@/db/use-live-query'
import { dateKey } from '../utils/add-pane-settings'

/** What the device remembers for the add pane, with the wallet the list shows. Undefined until the database has answered. */
export function useAddPaneSettings() {
  const date = useLiveQuery(settingQuery(dateKey))
  const walletId = useLiveQuery(settingQuery(rememberedWalletKey))
  const listWalletId = useLiveQuery(settingQuery(listWalletKey))
  const text = useLiveQuery(settingQuery(quickLineTextKey))
  return date && walletId && listWalletId && text
    ? {
        date: date[0]?.value,
        walletId: walletId[0]?.value,
        listWalletId: listWalletId[0]?.value,
        text: text[0]?.value ?? '',
      }
    : undefined
}
