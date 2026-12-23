import { moveToPane } from '@/shared/panes/pane-moves'
import { useList } from '../stores/list'
import { dropSelection } from './select-rows'

export function showAddPane() {
  // The pane shows the selection as long as there is one.
  dropSelection()
  useList.setState({
    chosen: undefined,
    month: undefined,
    searchFormOpen: false,
    paneOpen: true,
  })
}

export function openAdd() {
  showAddPane()
  moveToPane(3)
}
