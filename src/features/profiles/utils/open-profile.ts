import { keyIfRight, lockWithPassword } from '@/shared/password/password-key'
import { setTabProfile, tabProfile } from '@/shared/profile/tab-profile'
import {
  addProfile,
  markOpened,
  profileStillOpen,
  type Profile,
  type ProfileList,
} from '../logic/profile-list'
import { readList, writeList } from './stored-list'

export const profileOfTab = () => profileStillOpen(readList(), tabProfile())

// Not profileOfTab: an exit elsewhere would empty the name before this tab has heard of it.
export const openProfileName = () =>
  readList()?.profiles.find(({ id }) => id === tabProfile()?.id)?.name

// One page load opens at most one profile, so opening one starts the page over, at the same address.
function startOverIn(list: ProfileList, id: string, key?: string) {
  const profile = list.profiles.find((listed) => listed.id === id)
  if (profile) {
    writeList(markOpened(list, id))
    const { file, password, stamp } = profile
    const encryption = key === undefined ? undefined : { key, salt: password!.salt }
    setTabProfile({ id, file, encryption, stamp })
  }
  // Also for a profile that another tab has removed: the list is then read again.
  location.reload()
}

export function openProfile(id: string) {
  startOverIn(readList()!, id)
}

export async function openWithPassword({ id, password: lock }: Profile, password: string) {
  const key = await keyIfRight(password, lock!)
  if (key !== undefined) {
    startOverIn(readList()!, id, key)
  }
  return key !== undefined
}

export async function createProfile(name: string, password?: string) {
  const id = crypto.randomUUID()
  const made = password === undefined ? undefined : await lockWithPassword(password)
  // Read only now, as another tab may have changed the list while the key was made.
  startOverIn(addProfile(readList(), id, name, made?.lock), id, made?.key)
}
