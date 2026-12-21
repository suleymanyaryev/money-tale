import { useDetails } from '../stores/details'

const list = () => document.querySelector<HTMLElement>('section[aria-label="Transactions"]')

export function focusList() {
  useDetails.setState({ focus: false })
  list()?.querySelector<HTMLElement>('[id^="transaction-"][tabindex="0"]')?.focus()
}

/** For a row that is about to go, so the keys keep working when it has. */
export function focusListBox() {
  useDetails.setState({ focus: false })
  list()?.focus()
}
