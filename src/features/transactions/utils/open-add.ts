import { moveToPane } from '@/shared/panes/pane-moves'
import { useList } from '../stores/list'
import { useSearchLine } from '../stores/search-line'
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
  })
}

export function openAdd() {
  showAddPane()
  moveToPane(3)
}
