export interface Profile {
  id: string
  name: string
  /** The database file. It never changes, as PowerSync does not move data between files. */
  file: string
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

export function addProfile(list: ProfileList | undefined, id: string, name: string): ProfileList {
  return { ...list, profiles: [...(list?.profiles ?? []), { id, name, file: `${id}.db` }] }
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

export const otherNames = (profiles: Profile[], id: string) =>
  profiles.filter((profile) => profile.id !== id).map((profile) => profile.name)
