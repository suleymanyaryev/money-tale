// What closes a profile is loaded before any database is, and may not import one. So the database
// says here, once it is loaded, how to wait for its writes.
let wait: () => Promise<unknown> = () => Promise.resolve()

export function setWaitForWrites(work: typeof wait) {
  wait = work
}

export const waitForWrites = () => wait()

// What a feature has to write as its profile is left, such as the automatic backup. Exit calls it
// while the tab still knows the profile, so it takes from the tab what it needs before it awaits.
const nothing = () => Promise.resolve()
let atExit: () => Promise<unknown> = nothing

export function setWriteAtExit(work: typeof atExit) {
  atExit = work
  return () => {
    atExit = nothing
  }
}

export const writeAtExit = () => atExit()
