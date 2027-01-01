import { Plus } from 'lucide-react'
import { useId, useRef } from 'react'
import { KeyPill } from '@/shared/commands/key-pill'
import type { CreatedOrRefused } from '@/shared/errors/created-or-refused'
import type { Unit, UnitAndSize } from '@/shared/quantity/quantity'
import { Button } from '@/shared/ui/button'
import type { ItemRow } from '../logic/item-tree'
import { mergeSuggestions, moveSuggestions, type Product } from '../logic/products'
import { useNewProduct } from '../stores/new-product'
import { startNewProduct } from '../utils/new-product'
import { NewProductRow } from './new-product-row'
import { ProductRow } from './product-row'

interface ProductsTableProps {
  item: ItemRow
  items: ItemRow[]
  /** Of every item, as a product may be merged into one of another item. */
  products: Product[]
  units: Unit[]
  /** Gives the reason when the name is refused. */
  onAdd: (name: string) => Promise<CreatedOrRefused>
  /** Gives the reason when the change is refused. */
  onSave: (
    id: string,
    changes: Partial<UnitAndSize> & { name?: string },
  ) => Promise<string | undefined>
  onMove: (product: Product, item: ItemRow) => void
  onMerge: (product: Product, kept: Product) => void
  onDelete: (id: string) => void
}

export function ProductsTable({
  item,
  items,
  products,
  units,
  onAdd,
  onSave,
  onMove,
  onMerge,
  onDelete,
}: ProductsTableProps) {
  const headingId = useId()
  const reasonId = useId()
  const newButtonRef = useRef<HTMLButtonElement>(null)
  const adding = useNewProduct((state) => state.open)
  const own = products.filter(({ itemId }) => itemId === item.id)

  return (
    <div className="@container">
      <div className="mb-1 flex items-center justify-between gap-2">
        <h3 id={headingId} className="min-w-0 font-semibold wrap-anywhere">
          Products of {item.name}
        </h3>
        <Button ref={newButtonRef} onClick={startNewProduct}>
          <Plus size={14} aria-hidden /> New product <KeyPill command="new-product" />
        </Button>
      </div>
      {!adding && own.length === 0 ? (
        <p className="rounded-xl border border-edge px-4 py-6 text-center text-muted">
          No products. Add one with New product.
        </p>
      ) : (
        <table aria-labelledby={headingId} className="block w-full text-left @xl:table">
          <thead className="sr-only text-xs text-muted @xl:not-sr-only">
            <tr>
              <th className="px-2 py-1 font-normal">Name</th>
              <th className="px-2 py-1 font-normal">Usual unit and size</th>
              <th className="px-2 py-1 text-right font-normal">Used</th>
              <th className="px-2 py-1">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="block @xl:table-row-group">
            {own.map((product) => (
              <ProductRow
                key={product.id}
                product={product}
                units={units}
                itemsFor={(text) => moveSuggestions(text, product, items)}
                productsFor={(text) => mergeSuggestions(text, product, products, items, units)}
                onSave={(changes) => onSave(product.id, changes)}
                onMove={(name) =>
                  onMove(
                    product,
                    items.find((other) => other.name === name)!,
                  )
                }
                onMerge={(name) =>
                  onMerge(
                    product,
                    products.find((other) => other.name === name)!,
                  )
                }
                onDelete={() => onDelete(product.id)}
                reasonId={reasonId}
              />
            ))}
            {adding && <NewProductRow products={products} onAdd={onAdd} newButton={newButtonRef} />}
          </tbody>
        </table>
      )}
      {own.some(({ uses }) => uses > 0) && (
        <p id={reasonId} className="border-t border-edge px-2 pt-2 text-sm text-muted">
          A product cannot be deleted while a transaction uses it. Merge it into another one.
        </p>
      )}
    </div>
  )
}
