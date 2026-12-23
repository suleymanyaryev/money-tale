/** The id one step from the chosen one, held at the ends. With none chosen it is the first. */
export function neighbour(ids: string[], chosen: string | undefined, step: 1 | -1) {
  const at = chosen === undefined ? -1 : ids.indexOf(chosen)
  return ids[at === -1 ? 0 : Math.min(ids.length - 1, Math.max(0, at + step))]
}

/** The same from one that has left the ids. `before` are the ids when it was there. */
export function neighbourOfGone(ids: string[], before: string[], gone: string, step: 1 | -1) {
  const above = before.slice(0, before.indexOf(gone)).findLast((id) => ids.includes(id))
  const at = above === undefined ? -1 : ids.indexOf(above)
  return ids[step === 1 ? Math.min(ids.length - 1, at + 1) : Math.max(0, at)]
}
