import { useChosenItem } from '../stores/chosen-item'

export const chooseItem = (id: string | undefined) => useChosenItem.setState({ chosen: id })
