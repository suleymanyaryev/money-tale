/** The first matches, at least `count`, and the rest of the last day, whose total needs them all. */
export function drawnMatches<T extends { date: string }>(found: T[], count: number) {
  const next = found.findIndex(({ date }, at) => at >= count && date !== found[at - 1]?.date)
  return next === -1 ? found : found.slice(0, next)
}
