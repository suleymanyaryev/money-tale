import { useState } from 'react'
import { findQuery } from '@/db/find'
import { listedByIdsQuery } from '@/db/transactions'
import { useLiveAnswer } from '@/db/use-live-query'
import { drawnMatches } from '../logic/drawn-matches'
import { filteredWallet, type Filter } from '../logic/filters'
import { withLinkIds } from './use-transactions'

/** More than fills the list, so the end of it is reached by scrolling. */
const step = 60

/**
 * The transactions that match, of which only the first are read whole. `matches` is undefined while
 * no search is on, and only then, as the month shows in its place. `isSettled` is false while they
 * are still those of the filters before.
 */
export function useMatches(filters: Filter[]) {
  const key = JSON.stringify(filters)
  const start = { key, count: step, unfolded: {} as Record<string, boolean> }
  const [shown, setShown] = useState(start)
  // Every search starts from the top, with its receipts unfolded.
  if (shown.key !== key) {
    setShown(start)
  }
  const found = useLiveAnswer(filters.length > 0 ? findQuery(filters) : undefined)
  const drawn = drawnMatches(found.rows ?? [], shown.count)
  const read = useLiveAnswer(
    drawn.length > 0 ? listedByIdsQuery(drawn.map(({ id }) => id)) : undefined,
  )
  const rows = read.rows ?? []
  const isSearching = filters.length > 0
  const onlyWallet = filteredWallet(filters)
  return {
    isSettled: !isSearching || (found.isCurrent && (drawn.length === 0 || read.isCurrent)),
    matches: isSearching
      ? {
          key,
          /** All, with what the total needs of each. Undefined until the first answer. */
          found: found.rows,
          /** The drawn ones, whole. */
          rows: rows.map((row) => withLinkIds(row)),
          // Until the answer comes, the rows are of the filters before, and may be of several wallets.
          walletId: [...(found.rows ?? []), ...rows].every(
            ({ walletId }) => walletId === onlyWallet,
          )
            ? onlyWallet
            : undefined,
          unfolded: shown.unfolded,
          foldReceipt: (id: string, unfolded: boolean) =>
            setShown((state) => ({ ...state, unfolded: { ...state.unfolded, [id]: unfolded } })),
          hasMore: drawn.length < (found.rows?.length ?? 0),
          // It is asked for on and on until more rows show, and each answer takes a moment, so it
          // counts from the rows that show. Otherwise it would end in drawing every match.
          drawMore: () =>
            setShown((state) => ({
              ...state,
              count: Math.min(rows.length, drawn.length) + step,
            })),
        }
      : undefined,
  }
}
