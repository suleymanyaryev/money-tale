type RightPane = 'advanced search' | 'selection' | 'details' | 'add'

/** The right pane shows one thing at a time, the first of these. */
export function rightPane(on: {
  searchFormOpen: boolean
  isSelecting: boolean
  hasChosen: boolean
}): RightPane {
  if (on.searchFormOpen) {
    return 'advanced search'
  }
  if (on.isSelecting) {
    return 'selection'
  }
  return on.hasChosen ? 'details' : 'add'
}

const entryPanes: Record<RightPane, number> = {
  'advanced search': 2,
  selection: 1,
  details: 1,
  add: 3,
}

/** Neither receipts that are read nor a proposal have a quick line, so pane 2 is the place to start. */
export const entryPane = (shows: RightPane, isScanning: boolean) =>
  shows === 'add' && isScanning ? 2 : entryPanes[shows]
