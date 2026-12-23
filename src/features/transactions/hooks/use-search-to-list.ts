import { useEffect } from 'react'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { useSearchLine } from '../stores/search-line'
import { focusList } from '../utils/focus-list'

/** Gives the keyboard to a row once the list has the matches. Used where the list is drawn. */
export function useSearchToList(isSettled: boolean) {
  const toList = useSearchLine((state) => state.toList)
  useEffect(() => {
    // No handler of the parent changes it: the answer of the database does.
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (!toList || !isSettled) {
      return
    }
    useSearchLine.setState({ toList: false })
    if (usePaneStore.getState().activeNumber === 1) {
      focusList()
    }
  }, [toList, isSettled])
}
