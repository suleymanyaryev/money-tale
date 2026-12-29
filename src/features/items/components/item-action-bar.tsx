import { GitMerge, Trash2 } from 'lucide-react'
import { useRef } from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import { MergeInto } from '@/shared/panes/merge-into'
import { requestMerge } from '@/shared/panes/merge-request'
import { Button } from '@/shared/ui/button'
import { mergeChoices, type ItemRow } from '../logic/item-tree'

interface ItemActionBarProps {
  item: ItemRow
  items: ItemRow[]
  onMerge: (keepId: string) => void
  onDelete: () => void
}

export function ItemActionBar({ item, items, onMerge, onDelete }: ItemActionBarProps) {
  const mergeRef = useRef<HTMLButtonElement>(null)

  return (
    <div className="grid gap-3 border-t border-edge pt-5">
      <div className="flex flex-wrap gap-2">
        <Button ref={mergeRef} onClick={() => requestMerge(item.id)}>
          <GitMerge size={14} aria-hidden /> Merge <KeyPill command="merge-item" />
        </Button>
        <Button onClick={onDelete}>
          <Trash2 size={14} aria-hidden /> Delete <KeyPill command="delete-item" />
        </Button>
      </div>
      <MergeInto
        rowId={item.id}
        placeholder="Choose an item"
        options={mergeChoices(items, item.id).map(({ id, label }) => ({ value: id, label }))}
        onMerge={onMerge}
        mergeButton={mergeRef}
      />
    </div>
  )
}
