import { newItemParent, type ItemRow } from '../logic/item-tree'
import { useChosenItem } from '../stores/chosen-item'
import { closeNewProduct } from './new-product'

/** Keeps the empty form as it is when it is already open. */
export function startNewItem(items: ItemRow[]) {
  const { chosen, newParent, newForm } = useChosenItem.getState()
  useChosenItem.setState({
    chosen: 'new',
    newParent: newItemParent(items, chosen, newParent),
    newForm: chosen === 'new' ? newForm : crypto.randomUUID(),
    added: undefined,
  })
  closeNewProduct()
}
