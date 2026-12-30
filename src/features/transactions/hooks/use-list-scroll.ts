import { useEffect, useLayoutEffect, useRef } from 'react'
import { isDesktop } from '@/shared/ui/use-desktop'
import { receiptStop, transactionStop } from '../logic/day-entries'
import { useList } from '../stores/list'
import { useScanQueue } from '../stores/scan-queue'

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
  const shown = [month, addingDate, newId, order].join(' ')
  // The list is back from behind a photo, and stays where it was until it shows something else.
  const { placeBeforeScan } = useList.getState()
  const backRef = useRef(placeBeforeScan && { top: placeBeforeScan.top, shown })
  const gridRowShows = stops.includes(transactionStop(gridRowId ?? ''))

  useEffect(() => {
    boxRef.current!.scrollTop = 0
  }, [searchKey])

  useLayoutEffect(() => {
    const box = boxRef.current!
    return () => {
      // The photo of a scan takes the place of the list.
      if (useScanQueue.getState().queue.length > 0 && isDesktop()) {
        useList.setState({ placeBeforeScan: { month, top: box.scrollTop } })
      }
    }
  }, [month])

  useEffect(() => {
    useList.setState({ placeBeforeScan: undefined })
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-event-handler -- It scrolls what was just drawn, which no event handler can.
    if (backRef.current?.shown === shown) {
      boxRef.current!.scrollTop = backRef.current.top
      return
    }
    backRef.current = undefined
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
  }, [addingDate, newId, month, order, shown])

  useEffect(() => {
    if (onReceiptRow()) {
      return
    }
    const rowId = CSS.escape(transactionStop(gridRowId ?? ''))
    boxRef.current?.querySelector(`#${rowId}`)?.scrollIntoView({ block: 'nearest' })
  }, [gridRowId, gridRowShows])

  return boxRef
}
