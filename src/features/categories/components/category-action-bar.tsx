import { Archive, GitMerge, Trash2 } from 'lucide-react'
import { useId, useRef } from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import { MergeInto } from '@/shared/panes/merge-into'
import { requestMerge } from '@/shared/panes/merge-request'
import { Button } from '@/shared/ui/button'
import {
  whyNotDelete,
  type CategoryRow,
  type CategoryUses,
  type TreeRow,
} from '../logic/category-tree'
import { mergeChoices } from '../logic/merge-choices'

interface CategoryActionBarProps {
  category: TreeRow
  categories: CategoryRow[]
  /** Undefined until the database has answered. */
  uses: CategoryUses | undefined
  onArchive: () => void
  onMerge: (keepId: string) => void
  onDelete: () => void
}

export function CategoryActionBar({
  category,
  categories,
  uses,
  onArchive,
  onMerge,
  onDelete,
}: CategoryActionBarProps) {
  const mergeRef = useRef<HTMLButtonElement>(null)
  const reasonId = useId()
  const keptBecause = uses && whyNotDelete(category, categories, uses)

  return (
    <div className="grid gap-3 border-t border-edge pt-5">
      <div className="flex flex-wrap gap-2">
        <Button ref={mergeRef} onClick={() => requestMerge(category.id)}>
          <GitMerge size={14} aria-hidden /> Merge <KeyPill command="merge-category" />
        </Button>
        <Button onClick={onArchive}>
          <Archive size={14} aria-hidden /> Archive <KeyPill command="archive-category" />
        </Button>
        <Button
          disabled={!uses || keptBecause !== undefined}
          aria-describedby={keptBecause && reasonId}
          onClick={onDelete}
        >
          <Trash2 size={14} aria-hidden /> Delete{' '}
          <KeyPill command="delete-category" keptWhileUnusable />
        </Button>
      </div>
      {keptBecause && (
        <p id={reasonId} className="text-sm text-muted">
          {keptBecause}
        </p>
      )}
      <MergeInto
        rowId={category.id}
        placeholder="Choose a category"
        options={mergeChoices(categories, category.id).map(({ id, label }) => ({
          value: id,
          label,
        }))}
        onMerge={onMerge}
        mergeButton={mergeRef}
      />
    </div>
  )
}
