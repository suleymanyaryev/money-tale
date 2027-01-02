import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import type { CreatedOrRefused } from '@/shared/errors/created-or-refused'
import { isLeavingPage } from '@/shared/ui/leaving-page'
import { showMessage } from '@/shared/undo/undo-store'
import { useShownRefusal } from '../hooks/use-shown-refusal'
import { useNewProduct } from '../stores/new-product'
import { closeNewProduct } from '../utils/new-product'
import { pressEnd } from '../utils/press-end'
import { CellInput } from './cell-input'
import { usualUnitId } from './product-row'

interface NewProductRowProps {
  /** Of every item, as the live query has them. */
  products: { id: string }[]
  onAdd: (name: string) => Promise<CreatedOrRefused>
  /** Takes the focus on Escape. */
  newButton: RefObject<HTMLButtonElement | null>
}

/**
 * Adds when it is left, or with Enter. It stays until the live query has the new product, as the
 * keyboard is in it and goes on to the unit of that product.
 */
export function NewProductRow({ products, onAdd, newButton }: NewProductRowProps) {
  const requests = useNewProduct((state) => state.requests)
  const inputRef = useRef<HTMLInputElement>(null)
  const [typed, setTyped] = useState('')
  const [refusal, setRefusal] = useState<string>()
  const shownRefusalRef = useShownRefusal()
  /** The add that runs, until its product is listed. `asked` is the request it was typed for. */
  const [adding, setAdding] = useState<{ asked: number; id?: string }>()
  const listed = adding?.id !== undefined && products.some(({ id }) => id === adding.id)

  if (listed && adding.asked !== requests) {
    // Asked for again meanwhile, so it is the row of the next product.
    setTyped('')
    setAdding(undefined)
  }

  // The palette closing returns the focus to where it was, so the focus is taken in an effect.
  useEffect(() => inputRef.current?.focus(), [requests])

  // Before the browser paints, or the product shows twice.
  useLayoutEffect(() => {
    if (!listed) {
      return
    }
    if (document.activeElement === inputRef.current) {
      document.querySelector<HTMLElement>(`#${usualUnitId(adding.id!)}`)?.focus()
    }
    closeNewProduct()
  }, [listed, adding])

  async function add() {
    if (adding) {
      return
    }
    setAdding({ asked: requests })
    shownRefusalRef.current = undefined
    const answer = await onAdd(typed)
    if ('refusal' in answer) {
      await pressEnd()
      if (!inputRef.current || isLeavingPage()) {
        // The row goes with its page, or went meanwhile, as when another item was chosen.
        showMessage(answer.refusal)
        return
      }
      setRefusal(answer.refusal)
      shownRefusalRef.current = answer.refusal
      setAdding(undefined)
    } else {
      setAdding({ asked: requests, id: answer.id })
    }
  }

  async function closeOnceLeft() {
    await pressEnd()
    // The press may have been on "New product", which goes back to this row.
    if (document.activeElement !== inputRef.current) {
      closeNewProduct()
    }
  }

  return (
    <tr className="block border-t border-edge py-2 align-top @xl:table-row">
      <td className="block @xl:table-cell @xl:py-1">
        <CellInput
          ref={inputRef}
          aria-label="Name of the new product"
          placeholder="Name"
          value={typed}
          reason={refusal}
          readOnly={adding !== undefined}
          onChange={(event) => {
            setTyped(event.target.value)
            setRefusal(undefined)
            shownRefusalRef.current = undefined
          }}
          onBlur={(event) => {
            // A window losing the focus leaves the field the active element. Escape has closed the row.
            if (document.activeElement === event.currentTarget || !useNewProduct.getState().open) {
              return
            }
            if (typed) {
              void add()
            } else {
              void closeOnceLeft()
            }
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              void add()
            } else if (event.key === 'Escape') {
              closeNewProduct()
              newButton.current?.focus()
            }
          }}
          className="font-semibold"
        />
      </td>
      <td colSpan={3} className="hidden @xl:table-cell" />
    </tr>
  )
}
