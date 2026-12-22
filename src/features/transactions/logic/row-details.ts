import { eventText, peopleText, tagsText } from './marker-text'
import { shownOriginalAmount, type OriginalAmount } from './original-amount'

interface RowDetails {
  /** Shown here only next to an item, as the row's title is the item otherwise. */
  categoryName: string | undefined
  people: { id: string; name: string }[]
  tags: { id: string; name: string }[]
  events: { id: string; name: string }[]
  /** Set when all wallets are shown. */
  walletName: string | undefined
}

export function rowDetails(
  row: OriginalAmount & {
    personIds: string[]
    tagIds: string[]
    eventId: string | null
    note: string
  },
  { categoryName, people, tags, events, walletName }: RowDetails,
) {
  const original = shownOriginalAmount(row)
  return [
    categoryName,
    peopleText(row.personIds, people),
    tagsText(row.tagIds, tags),
    eventText(row.eventId, events),
    row.note,
    original && `orig ${original}`,
    walletName,
  ]
    .filter(Boolean)
    .join(' · ')
}
