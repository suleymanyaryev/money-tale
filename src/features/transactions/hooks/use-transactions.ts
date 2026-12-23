import { useLiveQuery } from '@/db/use-live-query'

/** A live query returns plain rows, so the link ids come as JSON text. */
export const withLinkIds = <T extends { personIds: string; tagIds: string }>(row: T) => ({
  ...row,
  personIds: JSON.parse(row.personIds) as string[],
  tagIds: JSON.parse(row.tagIds) as string[],
})

export function useTransactions<T extends { personIds: string; tagIds: string }>(
  query: Parameters<typeof useLiveQuery<T>>[0],
) {
  const rows = useLiveQuery(query)
  return rows?.map((row) => withLinkIds(row))
}
