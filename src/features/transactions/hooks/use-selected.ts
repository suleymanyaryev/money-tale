import { useEffect, useRef } from 'react'
import { leftOver } from '../logic/selection'
import { useSelection } from '../stores/selection'
import { leaveList } from '../utils/select-rows'

/**
 * The selected ones of the rows. `key` changes when the list becomes another one, with other
 * filters or another month or wallet, which clears the selection. `rows` is undefined until they are read.
 */
export function useSelected<Row extends { id: string }>(rows: Row[] | undefined, key: string) {
  const ids = new Set(useSelection((state) => state.ids))
  const listedRef = useRef(new Set<string>())
  useEffect(() => leaveList, [key])
  useEffect(() => {
    // No handler of the parent changes it: the answer of the database does.
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler
    if (!rows) {
      return
    }
    const before = listedRef.current
    listedRef.current = new Set(rows.map(({ id }) => id))
    const { ids: selected } = useSelection.getState()
    const left = leftOver(selected, before, listedRef.current)
    if (left.length < selected.length) {
      useSelection.setState({ ids: left })
    }
  }, [rows])
  return rows && ids.size > 0 ? rows.filter(({ id }) => ids.has(id)) : []
}
