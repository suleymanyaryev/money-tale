import { GitMerge, MoveRight, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useCommandStore } from '@/shared/commands/commands'
import { KeyPill } from '@/shared/commands/key-pill'
import { useButtonCommand } from '@/shared/commands/use-button-command'
import { unitText, type Unit, type UnitAndSize } from '@/shared/quantity/quantity'
import type { Suggestion } from '@/shared/suggestions/suggestions'
import { Button } from '@/shared/ui/button'
import { productDeleteKey, productMergeKey, productMoveKey } from '../logic/product-keys'
import { readUsualUnit, type Product } from '../logic/products'
import { useFocusedProduct } from '../stores/focused-product'
import { productRowId } from '../utils/focus-form'
import { createUnit } from '../utils/product-actions'
import { ProductCell, type CellAnswer } from './product-cell'
import { ProductTarget } from './product-target'

interface ProductRowProps {
  product: Product
  units: Unit[]
  itemsFor: (text: string) => Suggestion[]
  productsFor: (text: string) => Suggestion[]
  onSave: (changes: Partial<UnitAndSize> & { name?: string }) => Promise<string | undefined>
  onMove: (itemName: string) => void
  onMerge: (productName: string) => void
  onDelete: () => void
  /** The element that says why a used product cannot be deleted. */
  reasonId: string
}

export const usualUnitId = (productId: string) => `usual-unit-${productId}`

const leaveRow = (id: string) =>
  useFocusedProduct.setState(({ focused }) => ({ focused: focused === id ? undefined : focused }))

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
  const { id, name, uses } = product
  const hasKeyboard = useFocusedProduct((state) => state.focused === id)
  const moveRef = useButtonCommand<HTMLButtonElement>(productMoveKey, hasKeyboard)
  const mergeRef = useButtonCommand<HTMLButtonElement>(productMergeKey, hasKeyboard)
  const trashRef = useButtonCommand<HTMLButtonElement>(productDeleteKey, hasKeyboard && uses === 0)
  const keyboardProps = {
    onFocus: () => useFocusedProduct.setState({ focused: id }),
    // The palette takes the keyboard from the row, and its commands are still for the product.
    onBlur: () => {
      if (!useCommandStore.getState().paletteOpen) {
        leaveRow(id)
      }
    },
  }
  // The row saw no blur, so it is left as the palette closes. The focus coming back takes it again.
  useEffect(
    () =>
      useCommandStore.subscribe(({ paletteOpen }, was) => {
        if (!paletteOpen && was.paletteOpen) {
          leaveRow(id)
        }
      }),
    [id],
  )
  // A row that goes with the keyboard in it is not left first.
  useEffect(() => () => leaveRow(id), [id])

  const goBack = () => (open === 'move' ? moveRef : mergeRef).current?.focus()

  /** `known` also has the units made here that the live query has not given yet. */
  async function saveUsual(text: string, known: Unit[]): CellAnswer {
    const reading = readUsualUnit(text, known)
    if (reading.ok) {
      return onSave(reading.usual)
    }
    const { reason, missing } = reading
    const refusal = {
      reason,
      gone: `The usual unit and size “${text.trim()}” of ${name} was not saved: ${reason}.`,
    }
    if (!missing) {
      return refusal
    }
    return {
      ...refusal,
      offer: {
        label: `Create unit “${missing}”`,
        fix: async () => {
          const created = await createUnit(missing)
          return 'refusal' in created ? created.refusal : saveUsual(text, [...known, created])
        },
      },
    }
  }

  return (
    <>
      <tr
        {...keyboardProps}
        id={productRowId(id)}
        className="grid grid-cols-[minmax(0,1fr)_auto] gap-1 border-t border-edge py-2 align-top @xl:table-row"
      >
        <td className="col-span-2 @xl:py-1">
          <ProductCell
            label={`Name of ${name}`}
            stored={name}
            onSave={(text) => onSave({ name: text })}
            className="font-semibold"
          />
        </td>
        <td className="@xl:w-36 @xl:py-1">
          <ProductCell
            id={usualUnitId(id)}
            label={`Usual unit and size of ${name}`}
            stored={unitText(product, units)}
            placeholder="None"
            onSave={(text) => saveUsual(text, units)}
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
              <MoveRight size={14} aria-hidden /> Move{' '}
              {hasKeyboard && <KeyPill command={productMoveKey.id} />}
            </Button>
            <Button
              ref={mergeRef}
              aria-label={`Merge ${name}`}
              className="px-2"
              onClick={() => setOpen('merge')}
            >
              <GitMerge size={14} aria-hidden /> Merge{' '}
              {hasKeyboard && <KeyPill command={productMergeKey.id} />}
            </Button>
            <Button
              ref={trashRef}
              aria-label={`Delete ${name}`}
              aria-describedby={uses > 0 ? reasonId : undefined}
              disabled={uses > 0}
              className="px-2"
              onClick={onDelete}
            >
              <Trash2 size={14} aria-hidden /> Delete{' '}
              {hasKeyboard && <KeyPill command={productDeleteKey.id} />}
            </Button>
          </div>
        </td>
      </tr>
      {open && (
        <tr {...keyboardProps} className="block @xl:table-row">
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
