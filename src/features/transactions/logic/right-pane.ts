type RightPane = 'advanced search' | 'details' | 'add'

/** The right pane shows one thing at a time, the first of these. */
export function rightPane(on: { searchFormOpen: boolean; hasChosen: boolean }): RightPane {
  if (on.searchFormOpen) {
    return 'advanced search'
  }
  return on.hasChosen ? 'details' : 'add'
}

/** The number of the pane the page starts in. */
export const entryPane: Record<RightPane, number> = { 'advanced search': 2, details: 1, add: 3 }
