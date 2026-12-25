import { useEffect, type KeyboardEvent } from 'react'
import { matchesShortcut } from '@/shared/commands/shortcut'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { transactionStop } from '../logic/day-entries'
import { shiftMonth } from '../logic/months'
import { useList } from '../stores/list'
import { chooseTransaction } from '../utils/choose-transaction'
import { enterDetails } from '../utils/details-selection'
import { followCurrentRow } from '../utils/focus-list'
import {
  dropSelection,
  enterSelection,
  extendSelection,
  toggleSelected,
} from '../utils/select-rows'
import { usePlace } from './use-place'
import { useSearchToList } from './use-search-to-list'

interface ListKeysOptions {
  /** Changes when the list becomes another one. */
  key: string
  stops: string[]
  /** Another text when a row comes, goes or moves. */
  order: string
  /** False while the stops are still those of the list before. */
  isSettled: boolean
  /** The row that is chosen. Its stop need not be listed. */
  current: { rowId: string | undefined; stop: string | undefined }
  /** What the row at a stop selects. */
  idsOf: (stop: string) => string[]
  isSelecting: boolean
  month: string
  /** Set while the list is of a search. */
  search: { drawMore: () => void; clear: () => void } | undefined
}

const onRow = (target: EventTarget): target is HTMLElement =>
  target instanceof HTMLElement && target.id.startsWith(transactionStop(''))

export function useListKeys({
  key,
  stops,
  order,
  isSettled,
  current,
  idsOf,
  isSelecting,
  month,
  search,
}: ListKeysOptions) {
  const { isListed, stepFrom } = usePlace({ key, stops, isSettled }, current)
  const tabbableStop = isListed ? current.stop : stepFrom(1)
  useSearchToList(isSettled)

  useEffect(() => {
    if (usePaneStore.getState().activeNumber === 1) {
      followCurrentRow()
    }
  }, [order])

  const chosenHasLeft = current.rowId !== undefined && !isListed
  // For the commands, which the app shell mounts.
  useEffect(() => useList.setState({ chosenHasLeft }), [chosenHasLeft])

  function moveBy(step: 1 | -1, focused: string) {
    const stop = stepFrom(step, focused)
    if (stop === stops.at(-1)) {
      search?.drawMore()
    }
    if (stop?.startsWith(transactionStop(''))) {
      chooseTransaction(stop.slice(transactionStop('').length))
    } else if (stop) {
      document.querySelector<HTMLElement>(`#${CSS.escape(stop)}`)?.focus()
    }
    return stop
  }

  function extendBy(step: 1 | -1, focused: string) {
    const reached = moveBy(step, focused)
    const left = isListed ? current.stop : focused
    extendSelection([left, reached].flatMap((stop) => (stop ? idsOf(stop) : [])))
  }

  // Each of these returns whether the key was one of its own.

  function onArrow(event: KeyboardEvent) {
    const isNext = matchesShortcut(event, 'arrowdown') || matchesShortcut(event, 'j')
    if (!isNext && !matchesShortcut(event, 'arrowup') && !matchesShortcut(event, 'k')) {
      return false
    }
    const go = event.shiftKey ? extendBy : moveBy
    go(isNext ? 1 : -1, (event.target as HTMLElement).id)
    return true
  }

  function onRowKey(event: KeyboardEvent) {
    if (tabbableStop && matchesShortcut(event, 'x')) {
      toggleSelected(idsOf(tabbableStop))
      return true
    }
    if (isSelecting && matchesShortcut(event, 'escape')) {
      dropSelection()
      return true
    }
    if (!onRow(event.target) || !matchesShortcut(event, 'enter')) {
      return false
    }
    if (isSelecting) {
      enterSelection()
    } else {
      enterDetails(event.target.id.slice(transactionStop('').length))
    }
    return true
  }

  function onListKey(event: KeyboardEvent) {
    if (search && matchesShortcut(event, 'escape')) {
      search.clear()
    } else if (!search && matchesShortcut(event, '[')) {
      useList.setState({ month: shiftMonth(month, -1) })
    } else if (!search && matchesShortcut(event, ']')) {
      useList.setState({ month: shiftMonth(month, 1) })
    } else {
      return false
    }
    return true
  }

  function onKeyDown(event: KeyboardEvent) {
    if ((event.target as HTMLElement).closest('select, search, [role="combobox"]')) {
      return
    }
    if (onArrow(event) || onRowKey(event) || onListKey(event)) {
      event.preventDefault()
    }
  }

  return { tabbableStop, onKeyDown }
}
