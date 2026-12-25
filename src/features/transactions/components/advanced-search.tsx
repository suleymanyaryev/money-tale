import { useState } from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import { useButtonCommand } from '@/shared/commands/use-button-command'
import { Button } from '@/shared/ui/button'
import {
  addFilters,
  removeFilter,
  toFinishFilter,
  type Filter,
  type FilterLists,
  type NamedField,
} from '../logic/filters'
import { clearSearchKey } from '../logic/form-keys'
import { closeAdvancedSearch, endEmptySearch } from '../utils/open-search'
import { FormRow } from './form-row'
import { LimitFilter } from './limit-filter'
import { NameFilter } from './name-filter'
import { TextFilter } from './text-filter'

interface AdvancedSearchProps {
  filters: Filter[]
  lists: FilterLists
  edit: (filters: Filter[]) => void
  onClear: () => void
}

const names: { field: NamedField; label: string }[] = [
  { field: 'category', label: 'Category' },
  { field: 'item', label: 'Item' },
  { field: 'person', label: 'Person' },
  { field: 'tag', label: 'Tag' },
  { field: 'event', label: 'Event' },
  { field: 'shop', label: 'Shop' },
  { field: 'wallet', label: 'Wallet' },
]

export function AdvancedSearch({ filters, lists, edit, onClear }: AdvancedSearchProps) {
  // New fields each time, without what was typed in them and is no filter.
  const [cleared, setCleared] = useState(0)
  const clearRef = useButtonCommand<HTMLButtonElement>(clearSearchKey, true)
  const onlyToFinish = filters.some(({ field }) => field === 'finish')

  return (
    <form
      data-search
      onSubmit={(event) => {
        event.preventDefault()
        closeAdvancedSearch()
      }}
      onKeyDown={(event) => {
        // A field that used Esc itself, such as to close its suggestions, has prevented it.
        if (event.defaultPrevented || event.key !== 'Escape') {
          return
        }
        event.preventDefault()
        closeAdvancedSearch()
      }}
      onBlur={endEmptySearch}
      className="grid max-w-[640px] gap-2.5 text-[13px]"
    >
      <div className="border-b border-edge pb-2">
        <h2 className="text-base font-bold">Advanced search</h2>
        <p className="text-muted">
          Different fields must all match. Of several values in one field, any may match.
        </p>
      </div>
      <div key={cleared} className="grid gap-2.5">
        <TextFilter filters={filters} edit={edit} />
        <LimitFilter
          title="Date"
          fields={[
            { field: 'from', label: 'Date from', placeholder: '2026-10' },
            { field: 'to', label: 'Date to', placeholder: '2026-10-15' },
          ]}
          filters={filters}
          edit={edit}
        />
        <LimitFilter
          title="Amount"
          fields={[
            { field: 'min', label: 'Amount from', placeholder: '50' },
            { field: 'max', label: 'Amount to', placeholder: '100' },
          ]}
          filters={filters}
          edit={edit}
        />
        {names.map(({ field, label }) => (
          <NameFilter
            key={field}
            field={field}
            label={label}
            filters={filters}
            lists={lists}
            edit={edit}
          />
        ))}
        <LimitFilter
          title="Period"
          fields={[{ field: 'period', label: 'Period', placeholder: '2026-06..2026-11' }]}
          filters={filters}
          edit={edit}
        />
        <FormRow title="To finish">
          <label className="flex min-h-11 items-center gap-2 lg:min-h-9">
            <input
              type="checkbox"
              checked={onlyToFinish}
              onChange={() =>
                edit(
                  onlyToFinish
                    ? removeFilter(filters, toFinishFilter)
                    : addFilters(filters, [toFinishFilter]),
                )
              }
              className="size-4 accent-accent"
            />
            Only those marked “to finish”
          </label>
        </FormRow>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button primary type="submit">
          Go to the matches
        </Button>
        <Button
          ref={clearRef}
          onClick={() => {
            setCleared(cleared + 1)
            onClear()
          }}
        >
          Clear all <KeyPill command={clearSearchKey.id} />
        </Button>
        <p className="text-xs text-muted">The list follows as you type. Enter or Esc goes to it.</p>
      </div>
    </form>
  )
}
