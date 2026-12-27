import { useSyncExternalStore } from 'react'
import { tabProfile } from '@/shared/profile/tab-profile'
import { readList, subscribeToList } from '../utils/stored-list'

const openName = () => readList()?.profiles.find(({ id }) => id === tabProfile()?.id)?.name ?? ''

export function useProfileName() {
  // Not profileOfTab: an exit elsewhere would empty the name before this tab has heard of it.
  return useSyncExternalStore(subscribeToList, openName)
}
