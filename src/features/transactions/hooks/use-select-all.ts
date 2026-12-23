import { useEffect } from 'react'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { useSelection } from '../stores/selection'
import { focusList } from '../utils/focus-list'
import { selectIds } from '../utils/select-rows'

/** Selects all once the list has the rows it is of. Used where the list is drawn. */
export function useSelectAll(rows: { id: string }[], isSettled: boolean) {
  const allAsked = useSelection((state) => state.allAsked)
  useEffect(() => {
    // No handler of the parent changes it: the answer of the database does.
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (!allAsked || !isSettled) {
      return
    }
    useSelection.setState({ allAsked: false })
    selectIds(rows.map(({ id }) => id))
    if (usePaneStore.getState().activeNumber === 1) {
      focusList()
    }
  }, [allAsked, isSettled, rows])
}
