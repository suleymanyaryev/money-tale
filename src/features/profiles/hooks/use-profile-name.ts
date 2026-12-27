import { useSyncExternalStore } from 'react'
import { openProfileName } from '../utils/open-profile'
import { subscribeToList } from '../utils/stored-list'

export function useProfileName() {
  return useSyncExternalStore(subscribeToList, () => openProfileName() ?? '')
}
