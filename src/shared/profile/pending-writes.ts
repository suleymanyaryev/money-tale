// What closes a profile is loaded before any database is, and may not import one. So the database
// says here, once it is loaded, how to wait for its writes.
let wait: () => Promise<unknown> = () => Promise.resolve()

export function setWaitForWrites(work: typeof wait) {
  wait = work
}

export const waitForWrites = () => wait()
