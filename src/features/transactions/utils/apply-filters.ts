import type { useNavigate } from '@tanstack/react-router'
import { filterParams } from '../logic/filter-params'
import type { Filter } from '../logic/filters'
import { useSearchLine } from '../stores/search-line'

/** Puts the filters in the URL. On the page they take the place of the history entry. */
export async function applyFilters(
  navigate: ReturnType<typeof useNavigate>,
  filters: Filter[],
  { draft, replace }: { draft: string; replace: boolean },
) {
  useSearchLine.setState({ pending: filters, draft })
  await navigate({ to: '/', search: filterParams(filters), replace })
  if (useSearchLine.getState().pending === filters) {
    useSearchLine.setState({ pending: undefined })
  }
}
