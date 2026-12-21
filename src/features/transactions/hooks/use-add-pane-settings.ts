import { settingQuery } from '@/db/settings'
import { useLiveQuery } from '@/db/use-live-query'
import { dateKey, textKey, walletKey } from '../utils/add-pane-settings'

/** What the device remembers for the add pane. Undefined until the database has answered. */
export function useAddPaneSettings() {
  const date = useLiveQuery(settingQuery(dateKey))
  const walletId = useLiveQuery(settingQuery(walletKey))
  const text = useLiveQuery(settingQuery(textKey))
  return date && walletId && text
    ? { date: date[0]?.value, walletId: walletId[0]?.value, text: text[0]?.value ?? '' }
    : undefined
}
