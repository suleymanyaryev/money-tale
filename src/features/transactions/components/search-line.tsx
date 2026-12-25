import { Search, SlidersHorizontal } from 'lucide-react'
import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react'
import { useCommandStore } from '@/shared/commands/commands'
import { KeyPill } from '@/shared/commands/key-pill'
import { SuggestionPopover } from '@/shared/suggestions/suggestion-popover'
import { highlighted, matching, suggestionKey } from '@/shared/suggestions/suggestions'
import { Kbd } from '@/shared/ui/kbd'
import {
  addFilters,
  filterText,
  isSameFilter,
  namesOf,
  removeFilter,
  type Filter,
  type FilterLists,
} from '../logic/filters'
import { readSearchLine, withName } from '../logic/search-line'
import { useList } from '../stores/list'
import { useSearchLine } from '../stores/search-line'
import { focusLastChip } from '../utils/chip-keys'
import {
  closeAdvancedSearch,
  endEmptySearch,
  leaveSearch,
  openAdvancedSearch,
} from '../utils/open-search'
import { FilterChip } from './filter-chip'

interface SearchLineProps {
  filters: Filter[]
  /** What a search has before its first typed filter. None while a search is on. */
  starting: Filter[]
  lists: FilterLists
  /** Takes all filters, and what stays in the line. */
  edit: (filters: Filter[], draft?: string) => void
  /** Ends the search. */
  clear: () => void
}

export function SearchLine({ filters, starting, lists, edit, clear }: SearchLineProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  // The filters typed since the keyboard came here, which Shift+Enter keeps alone.
  const typedRef = useRef<Filter[]>([])
  // The filter that came with typed text, and goes with it when the text is erased.
  const withTextRef = useRef<Filter>(undefined)
  const draft = useSearchLine((state) => state.draft)
  const focus = useSearchLine((state) => state.focus)
  const formOpen = useList((state) => state.searchFormOpen)
  const armed = useCommandStore((state) => state.armed)
  // Where the arrows put the choice among the suggestions, until the text changes.
  const [moved, setMoved] = useState<number>()
  // Enter was pressed on a word that cannot be read, so the last word has its reason too.
  const [refused, setRefused] = useState(false)
  const base = [...starting, ...filters]
  const { typing } = readSearchLine(draft, lists, false)
  const [firstUnreadable] = readSearchLine(draft, lists, refused).unreadable
  const suggestions = typing ? matching(namesOf(lists[typing.field]), typing.name) : []
  const highlight = highlighted(suggestions, moved, typing?.name)

  useEffect(() => {
    if (focus) {
      inputRef.current?.focus()
    }
  }, [focus])

  function type(line: string) {
    setMoved(undefined)
    setRefused(false)
    const read = readSearchLine(line, lists, false)
    const [first, ...others] = filters
    const hasOnlyWithText =
      first &&
      others.length === 0 &&
      withTextRef.current &&
      isSameFilter(first, withTextRef.current)
    if (read.filters.length > 0) {
      withTextRef.current = undefined
      typedRef.current = addFilters(typedRef.current, read.filters)
      edit(addFilters(base, read.filters), read.left)
    } else if (read.text && starting.length > 0) {
      withTextRef.current = starting[0]
      edit(starting, line)
    } else if (line === '' && hasOnlyWithText) {
      clear()
    } else {
      useSearchLine.setState({ draft: line })
    }
  }

  function enter(line: string, replaces: boolean) {
    const read = readSearchLine(line, lists, true)
    const text: Filter[] = read.text ? [{ field: 'text', value: read.text }] : []
    const typed = addFilters(typedRef.current, [...read.filters, ...text])
    const left = read.unreadable.map(({ word }) => word).join(' ')
    const all = typed.length > 0 ? addFilters(base, typed) : filters
    typedRef.current = typed
    withTextRef.current = undefined
    setMoved(undefined)
    setRefused(left !== '')
    if (left) {
      edit(all, left)
      return
    }
    edit(replaces && typed.length > 0 ? typed : all)
    leaveSearch()
  }

  function onSuggestionKey(event: KeyboardEvent) {
    const suggested = suggestionKey(event.key, suggestions, highlight)
    const chosen = highlight === undefined ? undefined : suggestions[highlight]
    if (suggested?.kind === 'move') {
      setMoved(suggested.to)
    } else if (suggested) {
      take(suggested.suggestion.name)
    } else if (chosen && event.key === 'Enter' && event.shiftKey) {
      enter(withName(draft, typing!.field, chosen.name), true)
    } else if (chosen && event.key === 'Enter') {
      take(chosen.name)
    } else {
      return false
    }
    return true
  }

  const take = (name: string) => type(withName(draft, typing!.field, name))

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) {
      return
    }
    if (onSuggestionKey(event)) {
      event.preventDefault()
      return
    }
    if (event.key === 'Enter') {
      enter(draft, event.shiftKey)
    } else if (draft && event.key === 'Escape') {
      type('')
    } else if (event.key === 'Escape' || event.key === 'ArrowDown') {
      leaveSearch()
    } else if (!draft && filters.length > 0 && /^(Backspace|ArrowLeft)$/.test(event.key)) {
      focusLastChip(event.currentTarget)
    } else {
      return
    }
    event.preventDefault()
  }

  function onLeave(event: FocusEvent<HTMLElement>) {
    // A window losing the focus leaves the field the active element.
    const line = event.currentTarget
    if (!line.contains(event.relatedTarget) && !line.contains(document.activeElement)) {
      typedRef.current = []
    }
    endEmptySearch(event)
  }

  return (
    <search data-search data-chips onBlur={onLeave} className="group/search relative grid gap-1.5">
      <div className="relative">
        <Search
          size={15}
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
        />
        <input
          ref={inputRef}
          type="text"
          aria-label="Search"
          aria-invalid={firstUnreadable ? 'true' : undefined}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="search"
          placeholder={filters.length > 0 ? 'Add a filter' : 'potato /food #home-ag >50'}
          value={draft}
          onChange={(event) => type(event.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => useSearchLine.setState({ focus: false })}
          className="min-h-11 w-full rounded-ui border border-field bg-surface pr-12 pl-8.5 aria-invalid:border-danger lg:min-h-9 lg:pr-10"
        />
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
        {suggestions.length > 0 && (
          <SuggestionPopover
            suggestions={suggestions}
            highlight={highlight}
            onPick={({ name }) => take(name)}
            className="absolute inset-x-0 top-full mt-1"
            keys="↑ ↓ choose · Enter or Tab takes · Esc clears"
          />
        )}
      </div>
      {firstUnreadable ? (
        <p role="status" className="text-xs font-semibold text-danger">
          {firstUnreadable.reason}
        </p>
      ) : (
        // Keeps its line while it does not show, so nothing below it moves.
        <p className="invisible hidden text-xs text-muted group-focus-within/search:visible lg:block">
          Enter adds · ⇧ Enter replaces · ← filters · Esc list
        </p>
      )}
      {filters.length > 0 && (
        <ul aria-label="Filters" className="flex flex-wrap gap-1.5">
          {filters.map((filter) => (
            <li key={`${filter.field} ${filter.value}`} className="max-w-full">
              <FilterChip
                text={filterText(filter, lists)}
                onRemove={() => {
                  typedRef.current = removeFilter(typedRef.current, filter)
                  edit(removeFilter(filters, filter), draft)
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </search>
  )
}
