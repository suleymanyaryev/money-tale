import { addProduct, deleteProduct, mergeProduct, restoreProduct, saveProduct } from '@/db/products'
import { addUnit } from '@/db/units'
import { refusalOf } from '@/shared/errors/refusal-of'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import type { Unit } from '@/shared/quantity/quantity'
import type { Named } from '@/shared/names/named'
import type { Product } from '../logic/products'

/** The reason when it is refused, for the cell that holds the text. */
export const saveProductCell = (id: string, changes: Parameters<typeof saveProduct>[1]) =>
  refusalOf(() => saveProduct(id, changes), 'The product could not be saved. Try again.')

export const createUnit = (name: string): Promise<Unit | { refusal: string }> =>
  createdOrRefused(() => addUnit(name), 'The unit could not be created. Try again.')

export const createProduct = (name: string, itemId: string) =>
  createdOrRefused(() => addProduct({ name, itemId }), 'The product could not be added. Try again.')

async function createdOrRefused<Row>(
  add: () => Promise<Row>,
  fallback: string,
): Promise<Row | { refusal: string }> {
  let created: Row
  const refusal = await refusalOf(async () => {
    created = await add()
  }, fallback)
  return refusal === undefined ? created! : { refusal }
}

export const moveProductWithUndo = (product: Product, item: Named) =>
  attempt('Could not move the product', async () => {
    await saveProduct(product.id, { itemId: item.id })
    showMessage(`“${product.name}” moved to “${item.name}”.`, () =>
      undo(() => saveProduct(product.id, { itemId: product.itemId })),
    )
  })

export const mergeProductWithUndo = (product: Product, kept: Product) =>
  attempt('Could not merge the product', async () => {
    const { row, move } = await mergeProduct(product.id, kept.id)
    showMessage(`“${row.name}” merged into “${kept.name}”.`, () =>
      undo(() => restoreProduct(row, move)),
    )
  })

export const deleteProductWithUndo = (id: string) =>
  attempt('Could not delete the product', async () => {
    const row = await deleteProduct(id)
    showMessage('Product deleted.', () => undo(() => restoreProduct(row)))
  })
