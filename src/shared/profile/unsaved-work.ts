// The browser asks before a page with unsaved work is left, such as a scan. What leaves a page whose
// data is replaced or gone drops that work first, so that nobody can stay on it. It may not import the
// feature that holds the work, so the feature says here how to drop it.
const nothing = () => {}
let drop = nothing

export function setDropUnsavedWork(work: typeof drop) {
  drop = work
  return () => {
    drop = nothing
  }
}

export const dropUnsavedWork = () => drop()
