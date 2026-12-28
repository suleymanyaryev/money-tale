import { deleteProduct, mergeProduct, restoreProduct, saveProduct } from '@/db/products'
import { IntegrityError } from '@/shared/errors/integrity-error'
import { attempt, undo } from '@/shared/undo/undo-actions'
import { showMessage } from '@/shared/undo/undo-store'
import type { Named } from '@/shared/names/named'
import type { Product } from '../logic/products'

/** The reason when it is refused, for the cell that holds the text. */
export async function saveProductCell(id: string, changes: Parameters<typeof saveProduct>[1]) {
  try {
    await saveProduct(id, changes)
    return undefined
  } catch (error) {
    if (error instanceof IntegrityError) {
      return error.message
    }
    console.error('Could not save the product', error)
    return 'The product could not be saved. Try again.'
  }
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
