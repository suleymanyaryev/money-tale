import { useSyncExternalStore } from 'react'
import { profileOfTab } from '../utils/open-profile'
import { subscribeToList } from '../utils/stored-list'

/** The name of the open profile, also after another tab has renamed it. */
export function useProfileName() {
  return useSyncExternalStore(subscribeToList, () => profileOfTab()?.name ?? '')
}
