import { removeDatabaseFiles } from '@/db/profile-files'
import { earlierFile, removeProfile } from '../logic/profile-list'
import { tellTabsToExit } from './exit-profile'
import { whileNoTabHolds } from './profile-lock'
import { readList, writeList } from './stored-list'

// Those from before profiles cannot be asked whether they have gone.
const earlierTabsMs = 2000

// The row is kept when this fails, so that no data is left behind without one.
export async function deleteProfile(id: string) {
  try {
    const removed = whileNoTabHolds(id, () => removeFilesAndRow(id))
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
  if (profile.file === earlierFile) {
    await reloadTabsFromBeforeProfiles()
  }
  await removeDatabaseFiles(profile.file)
  // Read again, as another tab may have changed the list in the meantime.
  writeList(removeProfile(readList()!, id))
}

// A tab still running the version from before profiles hears no exit and holds no lock, and its next
// write can make a removed file again. It reloads on any message on this channel, into the choice.
async function reloadTabsFromBeforeProfiles() {
  const restores = new BroadcastChannel('money-tale-restore')
  restores.postMessage(null)
  restores.close()
  await new Promise((resolve) => setTimeout(resolve, earlierTabsMs))
}
