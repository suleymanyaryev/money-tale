import { useDetails } from '../stores/details'
import { useList } from '../stores/list'
import { useSearchLine } from '../stores/search-line'
import { focusList } from './focus-list'

export function openSearch() {
  useList.setState({ paneOpen: false })
  useDetails.setState({ focus: false })
  useSearchLine.setState({ focus: true })
}

/** Where the list pane starts. When the search opened the page, its line has the keyboard already. */
export function startList(pane: HTMLElement) {
  if (useSearchLine.getState().focus) {
    pane.querySelector<HTMLElement>(':scope search input')?.focus()
  } else {
    focusList()
  }
}
