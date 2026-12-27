import { useEffect } from 'react'
import { useCommandStore } from '@/shared/commands/commands'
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
    // The palette may have opened while the matches were read, and what is typed is for it.
    if (usePaneStore.getState().activeNumber === 1 && !useCommandStore.getState().paletteOpen) {
      focusList()
    }
  }, [toList, isSettled])
}
