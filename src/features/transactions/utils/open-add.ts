import { moveToPane } from '@/shared/panes/pane-moves'
import { useList } from '../stores/list'

export function showAddPane() {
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
