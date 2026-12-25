import { useEffect, useRef } from 'react'
import { useList } from '../stores/list'
import { forgetUnlisted, type ListedPart } from '../utils/choose-transaction'

/**
 * Lets go of the chosen transaction when the list becomes another one, by its `key`, that does not
 * have it. Otherwise `prefix x` would delete it while the keyboard is on a row of the new list. One
 * that an edit takes out of its list stays chosen. `chosen` is undefined until it is read.
 */
export function useForgetChosen(
  chosen: ListedPart | undefined,
  { key, rows, isSettled }: { key: string; rows: ListedPart[] | undefined; isSettled: boolean },
) {
  const checkedRef = useRef<string>(undefined)
  useEffect(() => {
    const isRead = isSettled && useList.getState().chosen === chosen?.id
    // No handler of the parent changes it: the answer of the database does.
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (!rows || !isRead || checkedRef.current === key) {
      return
    }
    checkedRef.current = key
    forgetUnlisted(chosen, rows)
  }, [chosen, isSettled, key, rows])
}
