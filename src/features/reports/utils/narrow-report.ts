import type { useNavigate } from '@tanstack/react-router'
import { filterParams, type Filter } from '@/features/transactions'
import type { ReportSearch } from '../logic/report-search'
import { changeReport } from './change-report'

/** The address of the same report under other filters, which take the place of all there were. */
export const withFilters =
  (filters: ReturnType<typeof filterParams>) =>
  ({ span, year, month, chosen }: ReportSearch) => ({ span, year, month, chosen, ...filters })

/**
 * Narrows the report to an item or a shop of the pane. Back returns to the one before. Any value of
 * a field matches, so the others of that field go. A filtered child of the item stays in its place,
 * as the row of the item had only that child.
 */
export function narrowReport(
  navigate: ReturnType<typeof useNavigate>,
  filters: Filter[],
  { field, id }: { field: 'item' | 'shop'; id: string },
  items: { id: string; parentId: string | null }[],
) {
  const children = new Set(items.filter(({ parentId }) => parentId === id).map((item) => item.id))
  const own = filters.filter(
    (filter) => filter.field === field && (filter.value === id || children.has(filter.value)),
  )
  const others = filters.filter((filter) => filter.field !== field)
  void changeReport(
    navigate,
    withFilters(filterParams([...others, ...(own.length > 0 ? own : [{ field, value: id }])])),
    { replace: false },
  )
}
