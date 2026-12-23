import { useEffect } from 'react'
import { useSelection } from '../stores/selection'
import { leaveList, selectOnlyListed } from '../utils/select-rows'

/**
 * The selected ones of the rows. `key` changes when the list becomes another one, with other
 * filters or another month or wallet, which clears the selection. `rows` is undefined until they are read.
 */
export function useSelected<Row extends { id: string }>(rows: Row[] | undefined, key: string) {
  const ids = useSelection((state) => state.ids)
  const awaited = useSelection((state) => state.awaited)
  useEffect(() => leaveList, [key])
  useEffect(() => {
    const isNone = ids.length === 0 && awaited.length === 0
    // No handler of the parent changes it: the answer of the database does.
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (rows && !isNone) {
      selectOnlyListed(rows.map(({ id }) => id))
    }
  }, [awaited, ids, rows])
  const selected = new Set(ids)
  return rows && selected.size > 0 ? rows.filter(({ id }) => selected.has(id)) : []
}
