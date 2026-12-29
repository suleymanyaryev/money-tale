import { GitMerge, Trash2 } from 'lucide-react'
import { useId, useRef } from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import { withArticle } from '@/shared/names/with-article'
import { MergeInto } from '@/shared/panes/merge-into'
import { requestMerge } from '@/shared/panes/merge-request'
import { Button } from '@/shared/ui/button'
import { mergeChoices, whyNotDelete, type Entry } from '../logic/entries'

interface EntryActionBarProps {
  entry: Entry
  entries: Entry[]
  /** Such as "person", for the select. */
  noun: string
  onMerge: (keepId: string) => void
  onDelete: () => void
}

export function EntryActionBar({ entry, entries, noun, onMerge, onDelete }: EntryActionBarProps) {
  const mergeRef = useRef<HTMLButtonElement>(null)
  const keptBecause = whyNotDelete(entry)
  const reasonId = useId()

  return (
    <div className="grid gap-3 border-t border-edge pt-5">
      <div className="flex flex-wrap gap-2">
        <Button ref={mergeRef} onClick={() => requestMerge(entry.id)}>
          <GitMerge size={14} aria-hidden /> Merge <KeyPill command="merge-entry" />
        </Button>
        <Button
          disabled={keptBecause !== undefined}
          aria-describedby={keptBecause && reasonId}
          onClick={onDelete}
        >
          <Trash2 size={14} aria-hidden /> Delete{' '}
          <KeyPill command="delete-entry" keptWhileUnusable />
        </Button>
      </div>
      {keptBecause && (
        <p id={reasonId} className="text-sm text-muted">
          {keptBecause}
        </p>
      )}
      <MergeInto
        rowId={entry.id}
        placeholder={`Choose ${withArticle(noun)}`}
        options={mergeChoices(entries, entry.id).map(({ id, name }) => ({
          value: id,
          label: name,
        }))}
        onMerge={onMerge}
        mergeButton={mergeRef}
      />
    </div>
  )
}
