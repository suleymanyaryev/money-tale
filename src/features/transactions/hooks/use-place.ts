import { useState } from 'react'
import { neighbour, neighbourOfGone } from '../logic/neighbour'

interface ListedStops {
  /** Changes when the list becomes another one, where the old place means nothing. */
  key: string
  stops: string[]
  /** False while the stops are still those of the list before. */
  isSettled: boolean
}

/**
 * Steps from the current row, also after an edit took it out of the list. `rowId` stays the same
 * then, while its stop may not: a transfer that has left no longer says which half was listed.
 */
export function usePlace(
  { key, stops, isSettled }: ListedStops,
  { rowId, stop }: { rowId: string | undefined; stop: string | undefined },
) {
  const [place, setPlace] = useState<{
    key: string
    rowId: string | undefined
    stop: string
    stops: string[]
  }>()
  const isListed = stop !== undefined && stops.includes(stop)
  const isNoted =
    place?.key === key &&
    place.rowId === rowId &&
    place.stop === stop &&
    place.stops.join(',') === stops.join(',')
  if (isSettled && isListed && !isNoted) {
    setPlace({ key, rowId, stop, stops })
  }
  const left = !isListed && place?.key === key && place.rowId === rowId ? place : undefined

  return {
    isListed,
    /** `focused` is where the keyboard is, which may be on a row though none is current. */
    stepFrom: (step: 1 | -1, focused?: string) => {
      if (left) {
        return neighbourOfGone(stops, left.stops, left.stop, step)
      }
      return neighbour(stops, isListed ? stop : focused, step)
    },
  }
}
