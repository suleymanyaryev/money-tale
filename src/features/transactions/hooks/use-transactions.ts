import { useLiveQuery } from '@/db/use-live-query'

/** A query of the transactions module, with the link ids it returns as JSON text read into lists. */
export function useTransactions<T extends { personIds: string; tagIds: string }>(
  query: Parameters<typeof useLiveQuery<T>>[0],
) {
  const rows = useLiveQuery(query)
  return rows?.map((row) => ({
    ...row,
    personIds: JSON.parse(row.personIds) as string[],
    tagIds: JSON.parse(row.tagIds) as string[],
  }))
}
