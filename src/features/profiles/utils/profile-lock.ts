// A tab with a profile open holds a shared lock until its page is gone, so whoever gets the lock
// alone knows that no tab can write the profile's files again. A removal that succeeds does not say
// that: an idle tab holds no file, and in WebKit its next write makes a removed file again.
const lockName = (id: string) => `money-tale-profile-${id}`

/** Resolves once this page holds the profile, which waits for a delete that is under way. */
export function holdProfile(id: string) {
  const { promise, resolve } = Promise.withResolvers<void>()
  void navigator.locks.request(lockName(id), { mode: 'shared' }, () => {
    resolve()
    return new Promise(() => {})
  })
  return promise
}

/** Runs `work` while no tab has the profile open. Rejects, with it not run, after `waitMs`. */
export function whileNoTabHolds(id: string, work: () => Promise<void>, waitMs: number) {
  return navigator.locks.request(lockName(id), { signal: AbortSignal.timeout(waitMs) }, work)
}
