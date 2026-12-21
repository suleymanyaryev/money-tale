/** The id one step from the chosen one, held at the ends. With none chosen it is the first. */
export function neighbour(ids: string[], chosen: string | undefined, step: 1 | -1) {
  const at = chosen === undefined ? -1 : ids.indexOf(chosen)
  return ids[at === -1 ? 0 : Math.min(ids.length - 1, Math.max(0, at + step))]
}
