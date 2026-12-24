import { Archive, GitMerge, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import { Button } from '@/shared/ui/button'
import { Select } from '@/shared/ui/select'
import type { CategoryRow, TreeRow } from '../logic/category-tree'
import { mergeChoices } from '../logic/merge-choices'
import { useMergeSelect } from '../stores/merge-select'
import { openMergeSelect } from '../utils/open-merge-select'

interface CategoryActionBarProps {
  category: TreeRow
  categories: CategoryRow[]
  onArchive: () => void
  onMerge: (keepId: string) => void
  onDelete: () => void
}

export function CategoryActionBar({
  category,
  categories,
  onArchive,
  onMerge,
  onDelete,
}: CategoryActionBarProps) {
  const mergeOpen = useMergeSelect((state) => state.categoryId === category.id)
  const focusRequest = useMergeSelect((state) => state.focusRequest)
  const [keepId, setKeepId] = useState('')
  const selectRef = useRef<HTMLSelectElement>(null)

  // The palette closing returns the focus to where it was, so the focus is taken in an effect.
  useEffect(() => selectRef.current?.focus(), [focusRequest, mergeOpen])

  const choices = mergeChoices(categories, category.id)
  const kept = choices.find(({ id }) => id === keepId)

  return (
    <div className="grid gap-3 border-t border-edge pt-5">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => openMergeSelect(category.id)}>
          <GitMerge size={14} aria-hidden /> Merge <KeyPill command="merge-category" />
        </Button>
        <Button onClick={onArchive}>
          <Archive size={14} aria-hidden /> Archive <KeyPill command="archive-category" />
        </Button>
        <Button onClick={onDelete}>
          <Trash2 size={14} aria-hidden /> Delete <KeyPill command="delete-category" />
        </Button>
      </div>
      {mergeOpen && (
        <div className="flex flex-wrap items-end gap-2">
          <Select
            ref={selectRef}
            label="Merge into"
            value={keepId}
            onChange={(event) => setKeepId(event.target.value)}
          >
            <option value="">Choose a category</option>
            {choices.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </Select>
          {kept && <Button onClick={() => onMerge(kept.id)}>Merge into {kept.label}</Button>}
        </div>
      )}
    </div>
  )
}
