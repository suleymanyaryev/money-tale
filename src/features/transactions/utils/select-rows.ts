import { extended, toggled } from '../logic/selection'
import { useList } from '../stores/list'
import { useSelection } from '../stores/selection'
import { focusListBox } from './focus-list'

export const toggleSelected = (ids: string[]) =>
  useSelection.setState((state) => ({ ids: toggled(state.ids, ids) }))

export const extendSelection = (ids: string[]) =>
  useSelection.setState((state) => ({ ids: extended(state.ids, ids) }))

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
