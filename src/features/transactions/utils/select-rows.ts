import { moveToPane, moveToPaneOnceShown } from '@/shared/panes/pane-moves'
import { extended, selectedOf, toggled } from '../logic/selection'
import { useList } from '../stores/list'
import { useSelection } from '../stores/selection'
import { focusListBox } from './focus-list'

export function selectIds(ids: string[]) {
  useSelection.setState(({ selecting }) => ({
    ids,
    awaited: [],
    selecting: selecting || ids.length > 0,
  }))
  // The form would cover what is selected.
  useList.setState({ searchFormOpen: false })
}

export const toggleSelected = (ids: string[]) =>
  selectIds(toggled(useSelection.getState().ids, ids))

export const extendSelection = (ids: string[]) =>
  selectIds(extended(useSelection.getState().ids, ids))

export function selectOnlyListed(listed: string[]) {
  const { ids, awaited } = useSelection.getState()
  const next = selectedOf(new Set(listed), { ids, awaited })
  if (next.ids.length !== ids.length || next.awaited.length !== awaited.length) {
    useSelection.setState(next)
  }
}

/** After an undo. Those that it put back may not be listed yet. The others are, or have left the list since. */
export function bringSelectionBack(ids: string[], putBack: string[]) {
  const back = new Set(putBack)
  selectIds(ids.filter((id) => !back.has(id)))
  useSelection.setState({ awaited: ids.filter((id) => back.has(id)), selecting: true })
  useList.setState({ paneOpen: false })
}

export const dropSelection = () => useSelection.setState({ ids: [], awaited: [], selecting: false })

/** The button that was tapped goes, and the list keeps the keyboard. */
export function startSelecting() {
  focusListBox()
  useSelection.setState({ selecting: true })
}

/** For a list that gives its place to another. */
export const leaveList = () =>
  useSelection.setState(({ listNumber }) => ({
    ids: [],
    awaited: [],
    selecting: false,
    listNumber: listNumber + 1,
  }))

/** On a phone the pane that showed the selection is over the list. */
export function leaveSelection() {
  dropSelection()
  useList.setState({ paneOpen: false })
}

/** The button that was tapped goes, and the list keeps the keyboard. */
export function leaveSelectionBar() {
  focusListBox()
  leaveSelection()
}

export function openSelection() {
  useList.setState({ paneOpen: true })
  moveToPaneOnceShown(2)
}

export function deselect(ids: string[]) {
  const gone = new Set(ids)
  const left = useSelection.getState().ids.filter((id) => !gone.has(id))
  if (left.length > 0) {
    selectIds(left)
  } else {
    leaveSelection()
  }
}

export function askForChange() {
  useList.setState({ searchFormOpen: false, paneOpen: true })
  useSelection.setState({ changeAsked: true })
}

export function askForAll() {
  // First, as an edited field keeps its text when the keyboard leaves it.
  focusListBox()
  useList.setState({ paneOpen: false })
  useSelection.setState({ allAsked: true })
}

export const focusSelection = (pane: HTMLElement) =>
  pane.querySelector<HTMLElement>(':scope section')?.focus()

/** From a row. The advanced search may still cover the selection, and then this only shows it. */
export function enterSelection() {
  if (useList.getState().searchFormOpen) {
    useList.setState({ searchFormOpen: false })
  } else {
    moveToPane(2)
  }
}
