import { receiptStop, transactionStop } from '../logic/day-entries'
import { useDetails } from '../stores/details'

const list = () => document.querySelector<HTMLElement>('section[aria-label="Transactions"]')

export function focusList() {
  useDetails.setState({ focus: false })
  const row = list()?.querySelector<HTMLElement>(
    `:is([id^="${CSS.escape(transactionStop(''))}"], [id^="${CSS.escape(receiptStop(''))}"])[tabindex="0"]`,
  )
  // A month with no transactions has no row; the list still takes the keys.
  ;(row ?? list())?.focus()
}

/** For a row that is about to go, so the keys keep working when it has. */
export function focusListBox() {
  useDetails.setState({ focus: false })
  list()?.focus()
}

export const listedIds = () =>
  [...(list()?.querySelectorAll(`[id^="${CSS.escape(transactionStop(''))}"]`) ?? [])].map(
    ({ id }) => id.slice(transactionStop('').length),
  )
