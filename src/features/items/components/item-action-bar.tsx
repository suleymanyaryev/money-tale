import { ChartLine, GitMerge, Trash2 } from 'lucide-react'
import { useId, useRef } from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import { MergeInto } from '@/shared/panes/merge-into'
import { requestMerge } from '@/shared/panes/merge-request'
import { Button } from '@/shared/ui/button'
import { mergeChoices, whyNotDelete, type ItemRow, type ItemUses } from '../logic/item-tree'
import { useFocusedProduct } from '../stores/focused-product'

interface ItemActionBarProps {
  item: ItemRow
  items: ItemRow[]
  /** Undefined until the database has answered. */
  uses: ItemUses | undefined
  onOpenPrices: () => void
  onMerge: (keepId: string) => void
  onDelete: () => void
}

export function ItemActionBar({
  item,
  items,
  uses,
  onOpenPrices,
  onMerge,
  onDelete,
}: ItemActionBarProps) {
  const mergeRef = useRef<HTMLButtonElement>(null)
  const reasonId = useId()
  const keptBecause = uses && whyNotDelete(item, items, uses)
  // The key is the product's then.
  const inProductRow = useFocusedProduct((state) => state.focused !== undefined)

  return (
    <div className="grid gap-3 border-t border-edge pt-5">
      <div className="flex flex-wrap gap-2">
        <Button onClick={onOpenPrices}>
          <ChartLine size={14} aria-hidden /> Price history <KeyPill command="item-prices" />
        </Button>
        <Button ref={mergeRef} onClick={() => requestMerge(item.id)}>
          <GitMerge size={14} aria-hidden /> Merge <KeyPill command="merge-item" />
        </Button>
        <Button
          disabled={!uses || keptBecause !== undefined}
          aria-describedby={keptBecause && reasonId}
          onClick={onDelete}
        >
          <Trash2 size={14} aria-hidden /> Delete{' '}
          <KeyPill command="delete-item" keptWhileUnusable={!inProductRow} />
        </Button>
      </div>
      {keptBecause && (
        <p id={reasonId} className="text-sm text-muted">
          {keptBecause}
        </p>
      )}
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
