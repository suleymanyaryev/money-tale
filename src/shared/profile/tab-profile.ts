/**
 * The profile that this tab has open, kept in `sessionStorage`: a refresh stays in it, and a new tab
 * starts without one.
 */
export interface TabProfile {
  id: string
  /** Kept here too, as the database is created before anything can be asked. */
  file: string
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
