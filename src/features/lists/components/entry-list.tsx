import type { KeyboardEvent } from 'react'
import { oneWord } from '@/shared/names/one-word'
import { enterRow } from '@/shared/panes/list-panes'
import type { Entry } from '../logic/entries'
import { useChosenEntry } from '../stores/chosen-entry'
import { chooseEntry } from '../utils/choose-entry'

interface EntryListProps {
  entries: Entry[]
  /** What the quick line marks the list with, such as `@`. */
  marker: string
}

export function EntryList({ entries, marker }: EntryListProps) {
  const chosenId = useChosenEntry((state) => state.chosen)
  // The list is one Tab stop: the chosen row, or the first.
  const tabbableId = entries.some(({ id }) => id === chosenId) ? chosenId : entries[0]?.id

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const { id } = entries[index]!
    if (event.key === 'Enter') {
      enterRow(event, chosenId === id, () => chooseEntry(id))
      return
    }
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key]
    if (!step) {
      return
    }
    event.preventDefault()
    const next = entries[index + step]
    if (!next) {
      return
    }
    chooseEntry(next.id)
    document.querySelector<HTMLElement>(`#entry-${next.id}`)?.focus()
  }

  return (
    <ul className="overflow-hidden rounded-xl border border-edge bg-surface">
      {entries.map(({ id, name, uses, builtIn }, index) => (
        <li key={id} className="border-t border-edge first:border-0">
          <button
            id={`entry-${id}`}
            type="button"
            aria-pressed={chosenId === id}
            tabIndex={id === tabbableId ? 0 : -1}
            onClick={(event) => {
              // Safari does not focus a button when it is clicked, and the arrows need the focus.
              event.currentTarget.focus()
              chooseEntry(id)
            }}
            onKeyDown={(event) => onKeyDown(event, index)}
            className="flex min-h-11 w-full items-baseline justify-between gap-3 px-3.5 py-2 text-left -outline-offset-2 hover:bg-tint aria-pressed:bg-tint aria-pressed:shadow-[inset_3px_0_var(--color-action)]"
          >
            <span className="truncate font-mono">{`${marker}${oneWord(name)}`}</span>
            {builtIn ? <span className="ml-auto text-xs text-muted">Built in</span> : null}
            <span className="text-xs text-muted tabular-nums">{uses}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
