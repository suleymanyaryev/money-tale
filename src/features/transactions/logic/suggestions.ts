export interface Suggestion {
  name: string
  create?: boolean
}

interface Lists {
  items: { name: string }[]
  /** The active ones. */
  categories: { name: string }[]
  /** The active ones. */
  wallets: { name: string }[]
}

const shown = 6

/** A category or a wallet is never created from the line, only an item. */
export function suggestionsFor(
  list: 'item' | 'category' | 'wallet',
  text: string,
  lists: Lists,
): Suggestion[] {
  const typed = text.trim()
  if (!typed && list === 'item') {
    return []
  }
  const wanted = typed.toLowerCase()
  const source =
    list === 'item' ? lists.items : list === 'category' ? lists.categories : lists.wallets
  const rank = (name: string) =>
    name.toLowerCase() === wanted ? 0 : name.toLowerCase().startsWith(wanted) ? 1 : 2
  const found = source
    .filter(({ name }) => name.toLowerCase().includes(wanted))
    .toSorted((a, b) => rank(a.name) - rank(b.name))
    .slice(0, shown)
    .map(({ name }): Suggestion => ({ name }))
  if (list === 'item' && typed && !found.some(({ name }) => name.toLowerCase() === wanted)) {
    found.push({ name: typed, create: true })
  }
  return found
}

/**
 * What Enter would take. `moved` is where the arrows put it. Without arrows "Create …" is never
 * chosen, so a typo does not become an item.
 */
export function highlighted(suggestions: Suggestion[], moved?: number) {
  if (moved !== undefined) {
    return Math.min(moved, suggestions.length - 1)
  }
  const first = suggestions.findIndex(({ create }) => !create)
  return first < 0 ? undefined : first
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
