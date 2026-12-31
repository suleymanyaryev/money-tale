import { useChosenItem } from '../stores/chosen-item'

/** The id of an item, or nothing. Choosing the chosen item again keeps its form as it is. */
export function chooseItem(id: string | undefined) {
  if (useChosenItem.getState().chosen !== id) {
    useChosenItem.setState({
      chosen: id,
      newParent: undefined,
      newForm: undefined,
      added: undefined,
    })
  }
}
