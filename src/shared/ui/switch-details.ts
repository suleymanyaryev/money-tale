/** Opens every `details` the selector finds, or closes them all when all are open. */
export function switchDetails(selector: string) {
  const found = [...document.querySelectorAll<HTMLDetailsElement>(selector)]
  const open = found.some((details) => !details.open)
  for (const details of found) {
    if (!open && details.contains(document.activeElement)) {
      // The keyboard would be left on something that no longer shows.
      details.querySelector('summary')!.focus()
    }
    details.open = open
  }
}
