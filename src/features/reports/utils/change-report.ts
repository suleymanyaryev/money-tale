import type { useNavigate } from '@tanstack/react-router'
import type { readSearch } from './read-search'

type Search = ReturnType<typeof readSearch>

/**
 * Another report in the address, worked out from the one there at this moment, so that two quick
 * presses are two changes. With `replace` it takes the place of the history entry.
 */
export const changeReport = (
  navigate: ReturnType<typeof useNavigate>,
  change: (search: Search) => Search,
  { replace }: { replace: boolean },
) => navigate({ from: '/reports', to: '/reports', search: change, replace })
