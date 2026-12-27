import { useEffect, useState, useSyncExternalStore } from 'react'
import {
  writeListForEarlierData,
  parseList,
  storedListText,
  subscribeToList,
} from '../utils/stored-list'

/** The list of profiles, once it was looked whether there is earlier data to put in it. */
export function useProfileList() {
  const text = useSyncExternalStore(subscribeToList, storedListText)
  const [looked, setLooked] = useState(false)
  const [error, setError] = useState<string>()

  useEffect(() => {
    writeListForEarlierData().then(
      () => setLooked(true),
      (error_: unknown) => {
        console.error('Could not look for earlier data', error_)
        setError(error_ instanceof Error ? error_.message : String(error_))
      },
    )
  }, [])

  return { loading: !looked, error, list: parseList(text) }
}
