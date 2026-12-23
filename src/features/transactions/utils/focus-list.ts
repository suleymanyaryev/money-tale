import { receiptStop, transactionStop } from '../logic/day-entries'
import { useDetails } from '../stores/details'
import { useList } from '../stores/list'
import { useSelection } from '../stores/selection'

const list = () => document.querySelector<HTMLElement>('section[aria-label="Transactions"]')

const rows = `:is([id^="${CSS.escape(transactionStop(''))}"], [id^="${CSS.escape(receiptStop(''))}"])`

/** The row that the keyboard comes to: the current one, or the one after it when it has left. */
const tabbableRow = () => list()?.querySelector<HTMLElement>(`${rows}[tabindex="0"]`)

export function focusList() {
  useDetails.setState({ focus: false })
  // A month with no transactions has no row; the list still takes the keys.
  ;(tabbableRow() ?? list())?.focus()
}

/** When the row with the keyboard has left the list, or another one is current now. */
export function followCurrentRow() {
  const at = document.activeElement
  if (at === document.body || at?.matches(`${rows}[tabindex="-1"]`)) {
    focusList()
  }
}

/** Undefined for the row of a receipt. */
export const transactionOfRow = ({ id }: Element) =>
  id.startsWith(transactionStop('')) ? id.slice(transactionStop('').length) : undefined

/** Of any part of the list, when it takes the keyboard. */
export function noteFocus(target: Element) {
  useList.setState({ focusedRow: transactionOfRow(target) })
  if (target.matches(rows)) {
    useSelection.setState({ lastStop: target.id })
  }
}

/** What the list has in the place of the chosen one: its own row, or the one to go to when it has none. */
export function placeOfChosen() {
  const own = list()?.querySelector(`${rows}[aria-pressed="true"]`)
  return own ? { ownRow: transactionOfRow(own) } : { next: tabbableRow() ?? undefined }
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
