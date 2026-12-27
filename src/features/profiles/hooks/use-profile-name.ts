import { useSyncExternalStore } from 'react'
import { tabProfile } from '@/shared/profile/tab-profile'
import { readList, subscribeToList } from '../utils/stored-list'

const openName = () => readList()?.profiles.find(({ id }) => id === tabProfile()?.id)?.name ?? ''

/** The name of the open profile, also after another tab has renamed it. */
export function useProfileName() {
  // Not profileOfTab: an exit elsewhere would empty the name before this tab has left.
  return useSyncExternalStore(subscribeToList, openName)
}
