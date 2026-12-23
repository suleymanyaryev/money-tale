import { useDetails } from '../stores/details'
import { useList } from '../stores/list'
import { useSearchLine } from '../stores/search-line'
import { focusList, focusListBox } from './focus-list'

export function openSearch() {
  useList.setState({ paneOpen: false })
  useDetails.setState({ focus: false })
  useSearchLine.setState({ focus: true, toList: false })
}

/** The rows may still be those from before the last key, and Enter on one would open it. */
export function leaveSearch() {
  focusListBox()
  useSearchLine.setState({ toList: true })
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
