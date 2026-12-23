import type { DayCard } from './day-cards'
import { receiptStop, transactionStop } from './day-entries'

/**
 * What the row at a stop of the keyboard selects: the lines of a receipt, every listed part of a
 * transfer, or the one transaction.
 */
export function idsOfStop({ rows, entries }: Pick<DayCard, 'rows' | 'entries'>, stop: string) {
  for (const entry of entries) {
    if (entry.kind === 'receipt' && receiptStop(entry.id) === stop) {
      return entry.lines.map(({ id }) => id)
    }
  }
  const at = rows.find(({ id }) => transactionStop(id) === stop)
  return rows
    .filter(({ id, transferId }) => id === at?.id || (transferId && transferId === at?.transferId))
    .map(({ id }) => id)
}

export function toggled(selected: string[], ids: string[]) {
  return ids.every((id) => selected.includes(id))
    ? selected.filter((id) => !ids.includes(id))
    : extended(selected, ids)
}

export const extended = (selected: string[], ids: string[]) => [...new Set([...selected, ...ids])]

/** A row that leaves the list leaves the selection. One that was not listed yet stays in it. */
export const leftOver = (selected: string[], before: Set<string>, now: Set<string>) =>
  selected.filter((id) => now.has(id) || !before.has(id))

/** Shift or Cmd, or Ctrl where there is no Cmd. */
export const isSelectClick = (event: Pick<MouseEvent, 'metaKey' | 'ctrlKey' | 'shiftKey'>) =>
  event.metaKey || event.ctrlKey || event.shiftKey
