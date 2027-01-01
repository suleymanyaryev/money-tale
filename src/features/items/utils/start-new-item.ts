import { newItemParent, shownItem, type ItemRow } from '../logic/item-tree'
import { useChosenItem } from '../stores/chosen-item'
import { useNewProduct } from '../stores/new-product'
import { closeNewProduct } from './new-product'

/** Keeps the empty form as it is when it is already open. */
export function startNewItem(items: ItemRow[]) {
  if (useNewProduct.getState().open && document.activeElement instanceof HTMLElement) {
    // The key goes without leaving the row, which writes the name typed in it when it is left.
    document.activeElement.blur()
  }
  const { chosen, newParent, newForm, added } = useChosenItem.getState()
  useChosenItem.setState({
    chosen: 'new',
    newParent: newItemParent(
      items,
      shownItem(items, chosen, added?.id),
      added ? added.parentId : newParent,
    ),
    newForm: chosen === 'new' ? newForm : crypto.randomUUID(),
    added: undefined,
  })
  closeNewProduct()
}
