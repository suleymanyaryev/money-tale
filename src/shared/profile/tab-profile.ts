/**
 * The profile that this tab has open, kept in `sessionStorage`: a refresh stays in it, and a new tab
 * starts without one.
 */
export interface TabProfile {
  id: string
  /** Kept here too, as the database is created before anything can be asked. */
  file: string
  /** For a profile with a password. */
  encryption?: {
    /** What its database is opened with. */
    key: string
    /** What the key was made with, which a protected backup carries. */
    salt: string
  }
  /** The exit stamp of the profile, as it was when the tab opened it. */
  stamp?: string
}

const key = 'profile'

export function tabProfile() {
  const stored = sessionStorage.getItem(key)
  return stored === null ? undefined : (JSON.parse(stored) as TabProfile)
}

export function setTabProfile(profile: TabProfile) {
  sessionStorage.setItem(key, JSON.stringify(profile))
}

export function clearTabProfile() {
  sessionStorage.removeItem(key)
}
