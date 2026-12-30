import { SlidersHorizontal } from 'lucide-react'
import { useEffect, useRef, type ComponentProps } from 'react'
import { useCommandStore } from '@/shared/commands/commands'
import { KeyPill } from '@/shared/commands/key-pill'
import { Kbd } from '@/shared/ui/kbd'
import { useList } from '../stores/list'
import { useSearchLine } from '../stores/search-line'
import {
  closeAdvancedSearch,
  endEmptySearch,
  leaveSearch,
  openAdvancedSearch,
} from '../utils/open-search'
import { FilterLine } from './filter-line'

type SearchLineProps = Pick<
  ComponentProps<typeof FilterLine>,
  'filters' | 'starting' | 'lists' | 'edit' | 'clear'
>

/** The filter line of the Transactions page, which its commands and the advanced search reach. */
export function SearchLine(props: SearchLineProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const draft = useSearchLine((state) => state.draft)
  const focus = useSearchLine((state) => state.focus)
  const formOpen = useList((state) => state.searchFormOpen)
  const armed = useCommandStore((state) => state.armed)

  useEffect(() => {
    if (focus) {
      inputRef.current?.focus()
    }
  }, [focus])

  return (
    <FilterLine
      {...props}
      // The page shows nothing before.
      areListsRead
      draft={draft}
      setDraft={(next) => useSearchLine.setState({ draft: next })}
      toList={leaveSearch}
      inputRef={inputRef}
      onBlur={(event) => {
        if (inputRef.current?.contains(event.target)) {
          useSearchLine.setState({ focus: false })
        }
        endEmptySearch(event)
      }}
    >
      {armed && (
        <span className="pointer-events-none absolute top-1/2 right-11 -translate-y-1/2 bg-surface">
          <Kbd shortcut="prefix /" />
        </span>
      )}
      <button
        type="button"
        aria-label="Advanced search"
        aria-expanded={formOpen}
        onClick={formOpen ? closeAdvancedSearch : openAdvancedSearch}
        className="absolute inset-y-px right-px grid w-11 place-content-center rounded-r-ui border-l border-edge text-muted hover:bg-tint aria-expanded:bg-tint aria-expanded:text-anchor lg:w-9"
      >
        <SlidersHorizontal size={15} aria-hidden />
        <KeyPill command="advanced-search" place="leftCorner" />
      </button>
    </FilterLine>
  )
}
