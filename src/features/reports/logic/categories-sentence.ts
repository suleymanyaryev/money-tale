import { changeOf } from './compared'
import type { CategoryLine } from './category-lines'

/** Undefined with nothing to name. The lines come with the largest change first, and so do the names. */
export function categoriesSentenceOf(lines: CategoryLine[], expenseBefore: number | undefined) {
  if (expenseBefore === undefined) {
    return undefined
  }
  const named = lines
    // "No category took more than usual" would say the opposite.
    .filter(({ categoryId }) => categoryId !== null)
    .map((line) => ({ name: line.name, by: changeOf(line)?.by ?? 0 }))
    .filter(({ by }) => by !== 0 && Math.abs(by) * 100 >= expenseBefore)
  const names = (some: typeof named) => some.slice(0, 3).map(({ name }) => name)
  const more = names(named.filter(({ by }) => by > 0))
  const less = names(named.filter(({ by }) => by < 0))
  return more.length + less.length > 0 ? { pattern: 'categories' as const, more, less } : undefined
}
