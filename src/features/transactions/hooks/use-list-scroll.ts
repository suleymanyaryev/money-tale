import { useEffect, useRef } from 'react'
import { receiptStop, transactionStop } from '../logic/day-entries'

const onReceiptRow = () =>
  document.activeElement instanceof HTMLElement &&
  document.activeElement.id.startsWith(receiptStop(''))

interface ScrollTargets {
  searchKey: string | undefined
  month: string
  /** Another text when a row comes, goes or moves. */
  order: string
  stops: string[]
  newId: string | undefined
  addingDate: string | undefined
  gridRowId: string | undefined
}

/** Gives the ref of the box that scrolls. */
export function useListScroll({
  searchKey,
  month,
  order,
  stops,
  newId,
  addingDate,
  gridRowId,
}: ScrollTargets) {
  const boxRef = useRef<HTMLDivElement>(null)
  const gridRowShows = stops.includes(transactionStop(gridRowId ?? ''))

  useEffect(() => {
    boxRef.current!.scrollTop = 0
  }, [searchKey])

  useEffect(() => {
    // Going from a line to a receipt's row brings the add pane back, which must not move the list.
    if (onReceiptRow()) {
      return
    }
    const box = boxRef.current
    const rowId = CSS.escape(transactionStop(newId ?? ''))
    const row = box?.querySelector(`#${rowId}`)
    // A new line is centred, so it never lands under the undo message at the bottom of the list.
    const target = row ?? box?.querySelector(`[data-day="${CSS.escape(addingDate ?? '')}"]`)
    target?.scrollIntoView({ block: row ? 'center' : 'start' })
  }, [addingDate, newId, month, order])

  useEffect(() => {
    if (onReceiptRow()) {
      return
    }
    const rowId = CSS.escape(transactionStop(gridRowId ?? ''))
    boxRef.current?.querySelector(`#${rowId}`)?.scrollIntoView({ block: 'nearest' })
  }, [gridRowId, gridRowShows])

  return boxRef
}
