import { useState } from 'react'
import { findQuery } from '@/db/find'
import { listedByIdsQuery } from '@/db/transactions'
import { useLiveAnswer } from '@/db/use-live-query'
import { drawnMatches } from '../logic/drawn-matches'
import type { Filter } from '../logic/filters'
import { withLinkIds } from './use-transactions'

/** More than fills the list, so the end of it is reached by scrolling. */
const step = 60

/**
 * The transactions that match, of which only the first are read whole. `matches` is undefined while
 * no search is on. `isSettled` is false while they are still those of the filters before.
 */
export function useMatches(filters: Filter[]) {
  const key = JSON.stringify(filters)
  const [asked, setAsked] = useState({ key, count: step })
  const count = asked.key === key ? asked.count : step
  const found = useLiveAnswer(filters.length > 0 ? findQuery(filters) : undefined)
  const drawn = drawnMatches(found.rows ?? [], count)
  const read = useLiveAnswer(
    drawn.length > 0 ? listedByIdsQuery(drawn.map(({ id }) => id)) : undefined,
  )
  const rows = found.rows?.length === 0 ? [] : read.rows
  const isSearching = filters.length > 0
  return {
    isSettled: !isSearching || (found.isCurrent && (drawn.length === 0 || read.isCurrent)),
    matches:
      isSearching && rows && found.rows
        ? {
            key,
            /** The drawn ones. Those of `found.rows` are all, with less of each. */
            rows: rows.map((row) => withLinkIds(row)),
            /** A search is over all wallets. */
            walletId: undefined,
            hasMore: drawn.length < found.rows.length,
            drawMore: () => setAsked({ key, count: drawn.length + step }),
          }
        : undefined,
  }
}
