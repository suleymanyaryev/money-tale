export interface Suggestion {
  /** Of what it names, for a list where two may have one name. */
  id?: string
  name: string
  /** The list the name is made in, for "Create …". */
  create?: 'item' | 'product' | 'person' | 'tag' | 'event' | 'shop' | 'unit'
  /** The heading it stands under. */
  group?: 'Products' | 'Items' | 'Create'
  /** The item of a product, or what tells a name from others like it. */
  of?: string
  /** What taking it writes, when that is not its name. */
  written?: string
  /** The usual unit and size of a product, or the unit last used with an item. */
  usual?: string
}

const shown = 6

/** How well a name matches the typed text, best first. */
export function rank(name: string, typed: string) {
  const lower = name.toLowerCase()
  const wanted = typed.trim().toLowerCase()
  if (lower === wanted) {
    return 0
  }
  return lower.startsWith(wanted) ? 1 : 2
}

export const allMatching = <T extends { name: string }>(list: T[], typed: string) =>
  list
    .filter(({ name }) => name.toLowerCase().includes(typed.trim().toLowerCase()))
    .toSorted((a, b) => rank(a.name, typed) - rank(b.name, typed))

export const matching = <T extends { name: string }>(list: T[], typed: string) =>
  allMatching(list, typed).slice(0, shown)

/**
 * What Enter would take: the best match for the typed text, in whichever group it is. `moved` is
 * where the arrows put it. Without arrows "Create …" is never chosen: it makes the name at once,
 * while an unknown name in the quick line is made only when its line is entered.
 */
export function highlighted(suggestions: Suggestion[], moved?: number, typed = '') {
  if (moved !== undefined) {
    return Math.min(moved, suggestions.length - 1)
  }
  const ranks = suggestions.map(({ name, create }) => (create ? Infinity : rank(name, typed)))
  const best = Math.min(...ranks)
  return best === Infinity ? undefined : ranks.indexOf(best)
}

export function moveHighlight(
  count: number,
  from: number | undefined,
  key: 'ArrowUp' | 'ArrowDown',
) {
  if (from === undefined) {
    return key === 'ArrowDown' ? 0 : count - 1
  }
  return (from + (key === 'ArrowDown' ? 1 : -1) + count) % count
}

export type SuggestionKey = { kind: 'move'; to: number } | { kind: 'take'; suggestion: Suggestion }

/** The arrows move the choice. Tab takes it, or the first "Create …" on purpose, which Enter never does. */
export function suggestionKey(
  key: string,
  suggestions: Suggestion[],
  highlight: number | undefined,
): SuggestionKey | undefined {
  if (suggestions.length === 0) {
    return undefined
  }
  if (key === 'ArrowUp' || key === 'ArrowDown') {
    return { kind: 'move', to: moveHighlight(suggestions.length, highlight, key) }
  }
  if (key === 'Tab') {
    return { kind: 'take', suggestion: suggestions[highlight ?? 0]! }
  }
  return undefined
}
