/** Puts the cursor on the row of the list the arrow keys start from. */
export function focusList() {
  document
    .querySelector<HTMLElement>(
      'section[aria-label="Transactions"] [id^="transaction-"][tabindex="0"]',
    )
    ?.focus()
}
