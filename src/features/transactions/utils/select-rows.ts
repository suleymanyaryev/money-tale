import { moveToPane } from '@/shared/panes/pane-moves'
import { extended, toggled } from '../logic/selection'
import { useList } from '../stores/list'
import { useSelection } from '../stores/selection'
import { focusListBox } from './focus-list'

export function selectIds(ids: string[]) {
  useSelection.setState({ ids })
  // The form would cover what is selected.
  useList.setState({ searchFormOpen: false })
}

export const toggleSelected = (ids: string[]) =>
  selectIds(toggled(useSelection.getState().ids, ids))

export const extendSelection = (ids: string[]) =>
  selectIds(extended(useSelection.getState().ids, ids))

export const dropSelection = () => useSelection.setState({ ids: [] })

/** On a phone the pane that showed the selection is over the list. */
export function leaveSelection() {
  dropSelection()
  useList.setState({ paneOpen: false })
}

export function askForAll() {
  // First, as an edited field keeps its text when the keyboard leaves it.
  focusListBox()
  useSelection.setState({ allAsked: true })
}

export const focusSelection = (pane: HTMLElement) =>
  pane.querySelector<HTMLElement>(':scope > section')?.focus()

/** From a row. The advanced search may still cover the selection, and then this only shows it. */
export function enterSelection() {
  if (useList.getState().searchFormOpen) {
    useList.setState({ searchFormOpen: false })
  } else {
    moveToPane(2)
  }
}
