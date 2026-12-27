import { setTabProfile, tabProfile } from '@/shared/profile/tab-profile'
import { addProfile, markOpened, type ProfileList } from '../logic/profile-list'
import { readList, writeList } from './stored-list'

/** The profile this tab has open, unless the list no longer has it. */
export function profileOfTab() {
  const tab = tabProfile()
  return readList()?.profiles.find(({ id }) => id === tab?.id)
}

// One page load opens at most one profile, so opening one starts the page over, at the same address.
function startOverIn(list: ProfileList, id: string) {
  const profile = list.profiles.find((listed) => listed.id === id)
  if (profile) {
    writeList(markOpened(list, id))
    setTabProfile({ id, file: profile.file })
  }
  // Also for a profile that another tab has removed: the list is then read again.
  location.reload()
}

export function openProfile(id: string) {
  startOverIn(readList()!, id)
}

export function createProfile(name: string) {
  const id = crypto.randomUUID()
  startOverIn(addProfile(readList(), id, name), id)
}
