import type { KeyboardEvent } from 'react'

export function keepTabInside(event: KeyboardEvent<HTMLElement>) {
  // A control that uses Tab itself, such as the quick line taking a suggestion, has prevented it.
  // While an input method composes, Tab is its own, such as to pick among its candidates.
  if (
    event.key !== 'Tab' ||
    event.nativeEvent.isComposing ||
    event.defaultPrevented ||
    event.altKey ||
    event.metaKey ||
    event.ctrlKey
  ) {
    return
  }
  event.preventDefault()
  // A list or a grid gives only its current row or cell a tab index, so it is one stop. A group
  // of radio buttons is one stop too, its checked one, as the browser would make it.
  const stops = [...event.currentTarget.querySelectorAll<HTMLElement>('*')].filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(':disabled, input[type="radio"]:not(:checked)') &&
      element.checkVisibility(),
  )
  // Not the target: a popup has given the keyboard back to its control, and is not inside.
  const from = document.activeElement!
  // happy-dom, which the tests run in, says a node comes before itself.
  const lies = (stop: HTMLElement, side: number) =>
    stop !== from && from.compareDocumentPosition(stop) & side
  const next = event.shiftKey
    ? (stops.findLast((stop) => lies(stop, Node.DOCUMENT_POSITION_PRECEDING)) ?? stops.at(-1))
    : (stops.find((stop) => lies(stop, Node.DOCUMENT_POSITION_FOLLOWING)) ?? stops[0])
  next?.focus()
}
