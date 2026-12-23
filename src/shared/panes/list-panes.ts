import type { KeyboardEvent } from 'react'
import { moveToPane, moveToPaneOnceShown } from './pane-moves'

// A page with a list in pane 1 and the form of the chosen row in pane 2.

export function focusChosenRow(pane: HTMLElement) {
  const row =
    pane.querySelector<HTMLElement>('[aria-pressed="true"]') ??
    pane.querySelector<HTMLElement>('[aria-pressed]')
  ;(row ?? firstControl(pane))?.focus()
}

export function focusFirstControl(pane: HTMLElement) {
  firstControl(pane)?.focus()
}

// A field goes before a button above it, such as Count.
// The Back button of the phone comes first, and is hidden from the desktop width up.
const firstControl = (pane: HTMLElement) =>
  pane.querySelector<HTMLElement>('input, select, textarea') ??
  pane.querySelector<HTMLElement>('button:not([data-phone-back])')

export function enterRow(event: KeyboardEvent, chosen: boolean, choose: () => void) {
  event.preventDefault()
  if (chosen) {
    moveToPane(2)
    return
  }
  // Pane 2 draws a row only after it is chosen, and choosing the chosen row draws nothing.
  moveToPaneOnceShown(2)
  choose()
}

/** The row that an arrow key moves to. None at either end, and for any other key. */
export function arrowRow<Row>(event: KeyboardEvent, rows: Row[], index: number) {
  const step = { ArrowUp: -1, ArrowDown: 1 }[event.key]
  if (!step) {
    return
  }
  event.preventDefault()
  return rows[index + step]
}
