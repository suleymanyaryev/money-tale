import { moveToPane, moveToPaneOnceShown } from './pane-moves'

// A page with a list in pane 1 and the form of the chosen row in pane 2.

/** The start of pane 1: the chosen row, else the first row, else the first control. */
export function focusChosenRow(pane: HTMLElement) {
  const row =
    pane.querySelector<HTMLElement>('[aria-pressed="true"]') ??
    pane.querySelector<HTMLElement>('[aria-pressed]')
  ;(row ?? firstControl(pane))?.focus()
}

/** The start of pane 2: the first field of the form, or the first button when it has none. */
export function focusFirstControl(pane: HTMLElement) {
  firstControl(pane)?.focus()
}

// The Back button of the phone comes first, and is hidden from the desktop width up.
const firstControl = (pane: HTMLElement) =>
  pane.querySelector<HTMLElement>('input, select, textarea, button:not(.lg\\:hidden)')

/** Enter on a row: chooses it and moves into its form. */
export function enterRow(chosen: boolean, choose: () => void) {
  if (chosen) {
    moveToPane(2)
    return
  }
  // Pane 2 draws a row only after it is chosen, and choosing the chosen row draws nothing.
  moveToPaneOnceShown(2)
  choose()
}
