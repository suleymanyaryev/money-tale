import { useId } from 'react'
import type { Unit, UnitAndSize } from '@/shared/quantity/quantity'
import type { ItemRow } from '../logic/item-tree'
import { mergeSuggestions, moveSuggestions, type Product } from '../logic/products'
import { ProductRow } from './product-row'

interface ProductsTableProps {
  item: ItemRow
  items: ItemRow[]
  /** Of every item, as a product may be merged into one of another item. */
  products: Product[]
  units: Unit[]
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
  onSave,
  onMove,
  onMerge,
  onDelete,
}: ProductsTableProps) {
  const headingId = useId()
  const reasonId = useId()
  const own = products.filter(({ itemId }) => itemId === item.id)

  return (
    <div className="@container">
      <h3 id={headingId} className="mb-1 font-semibold">
        Products of {item.name}
      </h3>
      {own.length === 0 ? (
        <p className="rounded-xl border border-edge px-4 py-6 text-center text-muted">
          No products. They are made with “Create product …” while you type a line in Transactions.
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
