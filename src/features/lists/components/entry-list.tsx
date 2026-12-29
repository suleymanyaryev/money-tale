import type { KeyboardEvent } from 'react'
import { oneWord } from '@/shared/names/one-word'
import { arrowRow, enterRow } from '@/shared/panes/list-panes'
import { ListRow } from '@/shared/panes/list-row'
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
    const next = arrowRow(event, entries, index)
    if (!next) {
      return
    }

    chooseEntry(next.id)
    document.querySelector<HTMLElement>(`#entry-${next.id}`)?.focus()
  }

  return (
    <ul className="overflow-hidden rounded-xl border border-edge bg-surface">
      {entries.map(({ id, name, uses, builtIn }, index) => (
        <li
          key={id}
          className="border-t border-edge first:rounded-t-[inherit] last:rounded-b-[inherit] first:border-0"
        >
          <ListRow
            id={`entry-${id}`}
            chosen={chosenId === id}
            tabbable={id === tabbableId}
            onChoose={() => chooseEntry(id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className="min-h-11 justify-between gap-3 px-3.5 py-2"
          >
            <span className="truncate font-mono">{`${marker}${oneWord(name)}`}</span>
            {builtIn ? <span className="ml-auto text-xs text-muted">Built in</span> : null}
            <span className="text-xs text-muted tabular-nums">{uses}</span>
          </ListRow>
        </li>
      ))}
    </ul>
  )
}
