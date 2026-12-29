import { itemUsesQuery } from '@/db/items'
import { useLiveAnswer } from '@/db/use-live-query'

/** Undefined until the database has answered for this item. */
export function useItemUses(itemId: string | undefined) {
  const query = itemId === undefined ? undefined : itemUsesQuery(itemId)
  const { rows, isCurrent } = useLiveAnswer(query)
  // The last item's row stays until then.
  return isCurrent ? rows?.[0] : undefined
}
