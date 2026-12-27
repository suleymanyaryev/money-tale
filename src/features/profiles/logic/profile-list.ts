import type { PasswordLock } from '@/shared/password/password-key'
import type { TabProfile } from '@/shared/profile/tab-profile'

export interface Profile {
  id: string
  name: string
  /** The database file. It never changes, as PowerSync does not move data between files. */
  file: string
  /** Absent without a password. */
  password?: PasswordLock
  /** Replaced by each exit, so that what a tab kept from before no longer counts. */
  stamp?: string
}

export interface ProfileList {
  profiles: Profile[]
  lastOpened?: string
}

const fromEarlierData: Profile = { id: 'main', name: 'Main', file: 'money-tale.db' }
export const earlierFile = fromEarlierData.file

/**
 * The list of a browser that has none yet is written only for data from before profiles. An empty
 * list, with every profile deleted, stays empty.
 */
export function listToStart(
  stored: ProfileList | undefined,
  hasEarlierData: boolean,
): ProfileList | undefined {
  return stored ?? (hasEarlierData ? { profiles: [fromEarlierData] } : undefined)
}

export function addProfile(
  list: ProfileList | undefined,
  id: string,
  name: string,
  password?: PasswordLock,
): ProfileList {
  const profile = { id, name, file: `${id}.db`, password }
  return { ...list, profiles: [...(list?.profiles ?? []), profile] }
}

export function renameProfile(list: ProfileList, id: string, name: string): ProfileList {
  const profiles = list.profiles.map((profile) =>
    profile.id === id ? { ...profile, name } : profile,
  )
  return { ...list, profiles }
}

export function markOpened(list: ProfileList, id: string): ProfileList {
  return { ...list, lastOpened: id }
}

export function removeProfile(list: ProfileList, id: string): ProfileList {
  const { lastOpened, ...rest } = list
  return {
    ...rest,
    profiles: list.profiles.filter((profile) => profile.id !== id),
    ...(lastOpened !== id && lastOpened !== undefined && { lastOpened }),
  }
}

/** The profile whose row takes the place of this one's when it goes. */
export function rowAfter(profiles: Profile[], id: string): Profile | undefined {
  const index = profiles.findIndex((profile) => profile.id === id)
  return profiles[index + 1] ?? profiles[index - 1]
}

export function markExited(list: ProfileList, id: string, stamp: string): ProfileList {
  return {
    ...list,
    profiles: list.profiles.map((profile) => (profile.id === id ? { ...profile, stamp } : profile)),
  }
}

/**
 * The profile that a tab has open, unless the list no longer has it or it was exited since the tab
 * opened it. A tab that the browser discarded hears no message of an exit, and comes back with what
 * it kept.
 */
export function profileStillOpen(list: ProfileList | undefined, tab: TabProfile | undefined) {
  return list?.profiles.find(({ id, stamp }) => id === tab?.id && stamp === tab.stamp)
}

export const otherNames = (profiles: Profile[], id: string) =>
  profiles.filter((profile) => profile.id !== id).map((profile) => profile.name)
