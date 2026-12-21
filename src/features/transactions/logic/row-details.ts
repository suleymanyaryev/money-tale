import { eventText, peopleText } from './marker-text'

interface RowDetails {
  /** Shown here only next to an item, as the row's title is the item otherwise. */
  categoryName: string | undefined
  people: { id: string; name: string }[]
  events: { id: string; name: string }[]
  /** Set when all wallets are shown. */
  walletName: string | undefined
}

export const rowDetails = (
  row: { personIds: string[]; eventId: string | null; note: string },
  { categoryName, people, events, walletName }: RowDetails,
) =>
  [
    categoryName,
    peopleText(row.personIds, people),
    eventText(row.eventId, events),
    row.note,
    walletName,
  ]
    .filter(Boolean)
    .join(' · ')
