import { useChosenItem } from '../stores/chosen-item'
import { closeNewProduct } from './new-product'

/** The id of an item, or nothing. Choosing the chosen item again keeps its form as it is. */
export function chooseItem(id: string | undefined) {
  if (useChosenItem.getState().chosen === id) {
    return
  }
  useChosenItem.setState({
    chosen: id,
    newParent: undefined,
    newForm: undefined,
    added: undefined,
  })
  closeNewProduct()
}
