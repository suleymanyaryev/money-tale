import { ArrowLeft } from 'lucide-react'
import { useLiveQuery } from '@/db/use-live-query'
import { PersonDebtsLink } from '@/features/debts'
import { Button } from '@/shared/ui/button'
import type { Entry } from '../logic/entries'
import { chooseEntry } from '../utils/choose-entry'
import { lists, type List } from '../utils/lists'
import { EntryPane } from './entry-pane'
import { MeasurePane } from './measure-pane'

interface ChosenEntryProps {
  list: List
  entry: Entry
  entries: Entry[]
}

/** Give it a new `key` for each entry. */
export function ChosenEntry({ list, entry, entries }: ChosenEntryProps) {
  const latest = useLiveQuery(list.latestQuery(entry.id))

  return (
    <>
      <Button data-phone-back className="mb-4 lg:hidden" onClick={() => chooseEntry(undefined)}>
        <ArrowLeft size={14} aria-hidden /> {list.title}
      </Button>
      {entry.builtIn ? (
        <MeasurePane name={entry.name} latest={latest ?? []} />
      ) : (
        <EntryPane
          entry={entry}
          entries={entries}
          noun={list.noun}
          debts={list === lists.people && <PersonDebtsLink personId={entry.id} />}
          latest={latest ?? []}
          check={list.check}
          onSave={(draft) => list.save(entry.id, draft)}
          onMerge={(keepId) =>
            void list.mergeWithUndo(entry.id, keepId, entries.find(({ id }) => id === keepId)!.name)
          }
          onDelete={() => void list.deleteWithUndo(entry.id)}
        />
      )}
    </>
  )
}
