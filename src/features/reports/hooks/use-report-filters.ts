import { useNavigate, useSearch } from '@tanstack/react-router'
import type { ComponentProps } from 'react'
import { eventsQuery } from '@/db/events'
import { itemsQuery } from '@/db/items'
import { peopleQuery } from '@/db/people'
import { shopsQuery } from '@/db/shops'
import { tagsQuery } from '@/db/tags'
import { useLiveQuery } from '@/db/use-live-query'
import { walletNamesQuery } from '@/db/wallets'
import { useFilterLine, type FilterLine } from '@/features/transactions'
import { changeReport } from '../utils/change-report'
import { narrowReport, withFilters } from '../utils/narrow-report'
import { leftOut } from '../utils/read-search'

type Categories = ComponentProps<typeof FilterLine>['lists']['category']

/** The filters in the address of the report, with the line that they are typed in. */
export function useReportFilters(categories: Categories | undefined) {
  const params = useSearch({ from: '/reports' })
  const navigate = useNavigate()
  const items = useLiveQuery(itemsQuery)
  const people = useLiveQuery(peopleQuery)
  const tags = useLiveQuery(tagsQuery)
  const events = useLiveQuery(eventsQuery)
  const shops = useLiveQuery(shopsQuery)
  const wallets = useLiveQuery(walletNamesQuery)
  const areListsRead = [categories, items, people, tags, events, shops, wallets].every(Boolean)
  const { line, applied } = useFilterLine({
    params,
    apply: (filters) => changeReport(navigate, withFilters(filters), { replace: true }),
    lists: {
      category: categories ?? [],
      item: items ?? [],
      person: people ?? [],
      tag: tags ?? [],
      event: events ?? [],
      shop: shops ?? [],
      wallet: wallets ?? [],
    },
    areListsRead,
    leftOut,
  })
  return {
    line,
    /** With the text that is still typed. Undefined until the names in them can be looked up. */
    filters: areListsRead || applied.length === 0 ? applied : undefined,
    isNarrowed: applied.length > 0,
    narrowTo: (field: 'item' | 'shop', id: string) =>
      narrowReport(navigate, line.filters, { field, id }, items ?? []),
  }
}
