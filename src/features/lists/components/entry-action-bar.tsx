import { GitMerge, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import { Button } from '@/shared/ui/button'
import { Select } from '@/shared/ui/select'
import { mergeChoices, whyNotDelete, type Entry } from '../logic/entries'
import { useMergeSelect } from '../stores/merge-select'
import { openMergeSelect } from '../utils/open-merge-select'

interface EntryActionBarProps {
  entry: Entry
  entries: Entry[]
  /** Such as "person", for the select. */
  noun: string
  onMerge: (keepId: string) => void
  onDelete: () => void
}

export function EntryActionBar({ entry, entries, noun, onMerge, onDelete }: EntryActionBarProps) {
  const mergeOpen = useMergeSelect((state) => state.entryId === entry.id)
  const focusRequest = useMergeSelect((state) => state.focusRequest)
  const [keepId, setKeepId] = useState('')
  const selectRef = useRef<HTMLSelectElement>(null)

  // The palette closing returns the focus to where it was, so the focus is taken in an effect.
  useEffect(() => selectRef.current?.focus(), [focusRequest, mergeOpen])

  const keptBecause = whyNotDelete(entry)
  const choices = mergeChoices(entries, entry.id)
  const kept = choices.find(({ id }) => id === keepId)

  return (
    <div className="grid gap-3 border-t border-edge pt-5">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => openMergeSelect(entry.id)}>
          <GitMerge size={14} aria-hidden /> Merge <KeyPill command="merge-entry" />
        </Button>
        {!keptBecause && (
          <Button onClick={onDelete}>
            <Trash2 size={14} aria-hidden /> Delete <KeyPill command="delete-entry" />
          </Button>
        )}
      </div>
      {keptBecause && <p className="text-sm text-muted">{keptBecause}</p>}
      {mergeOpen && (
        <div className="flex flex-wrap items-end gap-2">
          <Select
            ref={selectRef}
            label="Merge into"
            value={keepId}
            onChange={(event) => setKeepId(event.target.value)}
          >
            <option value="">Choose a {noun}</option>
            {choices.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </Select>
          {kept && <Button onClick={() => onMerge(kept.id)}>Merge into {kept.name}</Button>}
        </div>
      )}
    </div>
  )
}
