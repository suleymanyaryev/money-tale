import { GitMerge, MoveRight, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { unitText } from '@/shared/quantity/quantity'
import type { Suggestion } from '@/shared/suggestions/suggestions'
import { Button } from '@/shared/ui/button'
import {
  readUsualUnit,
  type ProductRow as Product,
  type Unit,
  type UsualUnit,
} from '../logic/products'
import { ProductCell } from './product-cell'
import { ProductTarget } from './product-target'

interface ProductRowProps {
  product: Product
  units: Unit[]
  itemsFor: (text: string) => Suggestion[]
  productsFor: (text: string) => Suggestion[]
  onSave: (changes: Partial<UsualUnit> & { name?: string }) => Promise<string | undefined>
  onMove: (itemName: string) => void
  onMerge: (productName: string) => void
  onDelete: () => void
  /** The element that says why a used product cannot be deleted. */
  reasonId: string
}

export function ProductRow({
  product,
  units,
  itemsFor,
  productsFor,
  onSave,
  onMove,
  onMerge,
  onDelete,
  reasonId,
}: ProductRowProps) {
  const [open, setOpen] = useState<'move' | 'merge'>()
  const moveRef = useRef<HTMLButtonElement>(null)
  const mergeRef = useRef<HTMLButtonElement>(null)
  const { name, uses } = product

  const goBack = () => (open === 'move' ? moveRef : mergeRef).current?.focus()

  async function saveUsual(text: string) {
    const reading = readUsualUnit(text, units)
    return reading.ok ? onSave(reading.usual) : reading.reason
  }

  return (
    <>
      <tr className="grid grid-cols-[minmax(0,1fr)_auto] gap-1 border-t border-edge py-2 align-top @xl:table-row">
        <td className="col-span-2 @xl:py-1">
          <ProductCell
            label={`Name of ${name}`}
            stored={name}
            onSave={(text) => onSave({ name: text })}
            className="font-semibold"
          />
        </td>
        <td className="@xl:w-44 @xl:py-1">
          <ProductCell
            label={`Usual unit and size of ${name}`}
            stored={unitText(product, units)}
            placeholder="None"
            onSave={saveUsual}
          />
        </td>
        <td className="self-center px-2 text-right text-muted tabular-nums @xl:pt-2.5">
          <span className="@xl:hidden">Used </span>
          {uses}
        </td>
        <td className="col-span-2 @xl:w-px @xl:py-1">
          <div className="flex justify-end gap-1">
            <Button
              ref={moveRef}
              aria-label={`Move ${name}`}
              className="px-2"
              onClick={() => setOpen('move')}
            >
              <MoveRight size={14} aria-hidden /> Move
            </Button>
            <Button
              ref={mergeRef}
              aria-label={`Merge ${name}`}
              className="px-2"
              onClick={() => setOpen('merge')}
            >
              <GitMerge size={14} aria-hidden /> Merge
            </Button>
            <Button
              aria-label={`Delete ${name}`}
              aria-describedby={uses > 0 ? reasonId : undefined}
              disabled={uses > 0}
              className="px-2"
              onClick={onDelete}
            >
              <Trash2 size={14} aria-hidden /> Delete
            </Button>
          </div>
        </td>
      </tr>
      {open && (
        <tr className="block @xl:table-row">
          <td colSpan={4} className="block @xl:table-cell">
            <ProductTarget
              key={open}
              label={open === 'move' ? `Move “${name}” to` : `Merge “${name}” into`}
              noun={open === 'move' ? 'item' : 'product'}
              suggestionsFor={open === 'move' ? itemsFor : productsFor}
              onPick={(picked) => {
                goBack()
                if (open === 'move') {
                  onMove(picked)
                } else {
                  onMerge(picked)
                }
              }}
              onCancel={goBack}
              onLeave={() => setOpen(undefined)}
            />
          </td>
        </tr>
      )}
    </>
  )
}
