// A tab with a profile open holds a shared lock until its page is gone, so whoever gets the lock
// alone knows that no tab can write the profile's files again. A removal that succeeds does not say
// that: an idle tab holds no file, and in WebKit its next write makes a removed file again.
const lockName = (id: string) => `money-tale-profile-${id}`

export function holdProfile(id: string) {
  const { promise, resolve } = Promise.withResolvers<void>()
  void navigator.locks.request(lockName(id), { mode: 'shared' }, () => {
    resolve()
    return new Promise(() => {})
  })
  return promise
}

// A tab leaves at once when told to. One that has not by then is frozen or stuck.
const leaveMs = 10_000

export function whileNoTabHolds(id: string, work: () => Promise<void>) {
  return navigator.locks.request(lockName(id), { signal: AbortSignal.timeout(leaveMs) }, work)
}
