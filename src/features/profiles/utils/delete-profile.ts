import { removeDatabaseFiles } from '@/db/profile-files'
import { removeProfile } from '../logic/profile-list'
import { tellTabsToExit } from './exit-profile'
import { whileNoTabHolds } from './profile-lock'
import { readList, writeList } from './stored-list'

// A tab leaves at once when told to. One that has not by then is frozen or stuck.
const leaveMs = 10_000

/**
 * Closes the profile in every tab, then removes its data and its row. Answers false when that could
 * not be done, with the row kept, so that no data is left behind without one.
 */
export async function deleteProfile(id: string) {
  try {
    const removed = whileNoTabHolds(id, () => removeFilesAndRow(id), leaveMs)
    // Told after the lock is asked for, so that a tab opening the profile now waits behind it.
    tellTabsToExit(id)
    await removed
    return true
  } catch (error) {
    console.error('Could not delete the profile', error)
    return false
  }
}

async function removeFilesAndRow(id: string) {
  const profile = readList()?.profiles.find((listed) => listed.id === id)
  if (!profile) {
    return
  }
  await removeDatabaseFiles(profile.file)
  // Read again, as another tab may have changed the list in the meantime.
  writeList(removeProfile(readList()!, id))
}
