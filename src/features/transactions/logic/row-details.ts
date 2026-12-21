import { peopleText } from './marker-text'

interface RowDetails {
  /** Shown here only next to an item, as the row's title is the item otherwise. */
  categoryName: string | undefined
  people: { id: string; name: string }[]
  /** Set when all wallets are shown. */
  walletName: string | undefined
}

export const rowDetails = (
  row: { personIds: string[]; note: string },
  { categoryName, people, walletName }: RowDetails,
) =>
  [categoryName, peopleText(row.personIds, people), row.note, walletName]
    .filter(Boolean)
    .join(' · ')
