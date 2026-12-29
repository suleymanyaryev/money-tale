import { Archive, GitMerge, Trash2 } from 'lucide-react'
import { useRef } from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import { MergeInto } from '@/shared/panes/merge-into'
import { requestMerge } from '@/shared/panes/merge-request'
import { Button } from '@/shared/ui/button'
import type { CategoryRow, TreeRow } from '../logic/category-tree'
import { mergeChoices } from '../logic/merge-choices'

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
  const mergeRef = useRef<HTMLButtonElement>(null)

  return (
    <div className="grid gap-3 border-t border-edge pt-5">
      <div className="flex flex-wrap gap-2">
        <Button ref={mergeRef} onClick={() => requestMerge(category.id)}>
          <GitMerge size={14} aria-hidden /> Merge <KeyPill command="merge-category" />
        </Button>
        <Button onClick={onArchive}>
          <Archive size={14} aria-hidden /> Archive <KeyPill command="archive-category" />
        </Button>
        <Button onClick={onDelete}>
          <Trash2 size={14} aria-hidden /> Delete <KeyPill command="delete-category" />
        </Button>
      </div>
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
