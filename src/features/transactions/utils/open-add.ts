import { moveToPane, startPaneOnceShown } from '@/shared/panes/pane-moves'
import { useList } from '../stores/list'
import { holdsAddPane, useScanQueue } from '../stores/scan-queue'
import { useSearchLine } from '../stores/search-line'
import { useSelection } from '../stores/selection'
import { focusEntered } from './grid-selection'
import { dropSelection } from './select-rows'

export function showAddPane() {
  // The pane shows the selection as long as there is one.
  dropSelection()
  // The list goes to the month of what is added, except behind a search, where it waits as it was.
  const isOn = useSearchLine.getState().applied.length > 0
  useList.setState({
    chosen: undefined,
    ...(!isOn && { month: undefined }),
    searchFormOpen: false,
    paneOpen: true,
    photoOpen: false,
  })
}

export function openAdd() {
  const { searchFormOpen, chosen } = useList.getState()
  const isCovered = searchFormOpen || chosen !== undefined || useSelection.getState().ids.length > 0
  showAddPane()
  if (!holdsAddPane(useScanQueue.getState())) {
    moveToPane(3)
  } else if (isCovered) {
    // What covers it is pane 2 as well, until the page is drawn again.
    startPaneOnceShown(2)
  } else {
    focusEntered()
  }
}
