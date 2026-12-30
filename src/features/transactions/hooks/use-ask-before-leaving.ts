import { useEffect } from 'react'
import { setDropUnsavedWork } from '@/shared/profile/unsaved-work'
import { holdsAddPane, useScanQueue } from '../stores/scan-queue'
import { dropScans } from '../utils/scan-queue'

const ask = (event: BeforeUnloadEvent) => event.preventDefault()

/** While a scanned receipt waits, is read or is open as a proposal, the browser asks before a refresh or a close. */
export function useAskBeforeLeaving() {
  useEffect(() => {
    // Not drawn from the store: a page that drops the queue and leaves at once is not drawn again.
    const listen = (state: ReturnType<typeof useScanQueue.getState>) => {
      if (holdsAddPane(state)) {
        addEventListener('beforeunload', ask)
      } else {
        removeEventListener('beforeunload', ask)
      }
    }
    listen(useScanQueue.getState())
    const unsubscribe = useScanQueue.subscribe(listen)
    const forgetDrop = setDropUnsavedWork(dropScans)
    return () => {
      unsubscribe()
      forgetDrop()
      removeEventListener('beforeunload', ask)
    }
  }, [])
}
