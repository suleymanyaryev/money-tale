import { useState } from 'react'
import { findQuery } from '@/db/find'
import { listedByIdsQuery } from '@/db/transactions'
import { useLiveQuery } from '@/db/use-live-query'
import { drawnMatches } from '../logic/drawn-matches'
import type { Filter } from '../logic/filters'
import { useTransactions } from './use-transactions'

/** More than fills the list, so the end of it is reached by scrolling. */
const step = 60

/** The transactions that match, of which only the first are read whole. Undefined while no search is on. */
export function useMatches(filters: Filter[]) {
  const key = JSON.stringify(filters)
  const [asked, setAsked] = useState({ key, count: step })
  const count = asked.key === key ? asked.count : step
  const found = useLiveQuery(filters.length > 0 ? findQuery(filters) : undefined)
  const drawn = drawnMatches(found ?? [], count)
  const read = useTransactions(
    drawn.length > 0 ? listedByIdsQuery(drawn.map(({ id }) => id)) : undefined,
  )
  const rows = found?.length === 0 ? [] : read
  if (!found || !rows || filters.length === 0) {
    return
  }
  return {
    key,
    /** Every match, also those not drawn. */
    found,
    /** The drawn ones. */
    rows,
    /** A search is over all wallets. */
    walletId: undefined,
    hasMore: drawn.length < found.length,
    drawMore: () => setAsked({ key, count: drawn.length + step }),
  }
}
