import { hasDatabaseFile } from '@/db/profile-files'
import { earlierFile, listToStart, type ProfileList } from '../logic/profile-list'

// Outside every database, as it is read before any of them is open.
const key = 'profiles'
const changedHere = 'profiles-changed'

export const storedListText = () => localStorage.getItem(key)

export const parseList = (text: string | null) =>
  text === null ? undefined : (JSON.parse(text) as ProfileList)

export const readList = () => parseList(storedListText())

export function writeList(list: ProfileList) {
  localStorage.setItem(key, JSON.stringify(list))
  // The browser's `storage` event goes to the other tabs only.
  dispatchEvent(new Event(changedHere))
}

export function subscribeToList(onChange: () => void) {
  addEventListener('storage', onChange)
  addEventListener(changedHere, onChange)
  return () => {
    removeEventListener('storage', onChange)
    removeEventListener(changedHere, onChange)
  }
}

/** In a browser with no list yet, writes one for the data entered before profiles existed. */
export async function writeListForEarlierData() {
  if (readList()) {
    return
  }
  const found = await hasDatabaseFile(earlierFile)
  // Read again, as another tab may have written the list in the meantime.
  const list = listToStart(readList(), found)
  if (list) {
    writeList(list)
  }
}
