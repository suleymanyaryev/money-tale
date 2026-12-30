import type { FocusEvent } from 'react'
import { moveToPane } from '@/shared/panes/pane-moves'
import { useList } from '../stores/list'
import { useSearchLine } from '../stores/search-line'
import { releaseDetailsCursor } from './details-state'
import { focusList, focusListBox } from './focus-list'
import { keepEditedField } from './keep-edited-field'
import { closePhonePane, uncoverList } from './list-view'

export function openSearch() {
  closePhonePane()
  releaseDetailsCursor()
  useSearchLine.setState({ focus: true, toList: false })
}

/** For a part that takes the keyboard itself: neither the line nor the matches may take it then. */
export const keepKeyboardFromSearch = () => useSearchLine.setState({ focus: false, toList: false })

/** The rows may still be those from before the last key, and Enter on one would open it. */
export function leaveSearch() {
  focusListBox()
  useSearchLine.setState({ toList: true })
}

/** `[data-search]` is around the line, and around the advanced search. */
export const isInSearch = (element: Element | null) =>
  element !== null && element.matches('[data-search] *')

export const forgetStartedSearch = () => useSearchLine.setState({ started: false })

export function endEmptySearch({ relatedTarget }: FocusEvent) {
  // A window losing the focus leaves the field the active element.
  const goesTo = relatedTarget ?? document.activeElement
  if (useSearchLine.getState().applied.length === 0 && !isInSearch(goesTo)) {
    forgetStartedSearch()
  }
}

export function openAdvancedSearch() {
  keepEditedField()
  if (useList.getState().searchFormOpen) {
    moveToPane(2)
  }
  keepKeyboardFromSearch()
  useList.setState({ searchFormOpen: true, paneOpen: true })
}

export function closeAdvancedSearch() {
  uncoverList()
  leaveSearch()
}

/** With the keyboard on the first match, whatever was chosen before. */
export function openToFinish() {
  // First, as an edited field keeps its text when the keyboard leaves it.
  focusListBox()
  useList.setState({ chosen: undefined, receiptRow: undefined, paneOpen: false })
  useSearchLine.setState({ focus: false, toList: true })
}

/** Where the list pane starts. A search that opened the page says where the keyboard goes. */
export function startList(pane: HTMLElement) {
  const { focus, toList } = useSearchLine.getState()
  if (toList) {
    focusListBox()
  } else if (focus) {
    pane.querySelector<HTMLElement>(':scope search input')?.focus()
  } else {
    focusList()
  }
}
