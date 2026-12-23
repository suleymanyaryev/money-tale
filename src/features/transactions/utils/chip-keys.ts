import type { KeyboardEvent } from 'react'

const chipsOf = (element: Element) => [
  ...element.closest('[data-chips]')!.querySelectorAll<HTMLElement>('[data-chip]'),
]
const fieldOf = (element: Element) =>
  element.closest('[data-chips]')!.querySelector<HTMLElement>('input')

export const focusLastChip = (from: Element) => chipsOf(from).at(-1)?.focus()

/** Before a chip goes: the keyboard moves to the one before it, else the next, else the field. */
export function leaveChip(chip: Element) {
  const chips = chipsOf(chip)
  const at = chips.indexOf(chip as HTMLElement)
  const next = chips[at - 1] ?? chips[at + 1] ?? fieldOf(chip)
  next?.focus()
}

/** The keys of a chip. `[data-chips]` is around the chips and the field they belong to. */
export function onChipKey(event: KeyboardEvent<HTMLElement>) {
  const chip = event.currentTarget
  const chips = chipsOf(chip)
  const at = chips.indexOf(chip)
  if (event.key === 'ArrowLeft') {
    chips[at - 1]?.focus()
  } else if (event.key === 'ArrowRight') {
    const next = chips[at + 1] ?? fieldOf(chip)
    next?.focus()
  } else if (/^(Backspace|Delete|Enter)$/.test(event.key)) {
    chip.click()
  } else if (event.key === 'Escape') {
    fieldOf(chip)?.focus()
  } else {
    if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      // The browser then types the character there.
      fieldOf(chip)?.focus()
    }
    return
  }
  event.preventDefault()
}
