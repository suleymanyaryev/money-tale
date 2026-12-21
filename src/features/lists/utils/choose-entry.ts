import { useChosenEntry } from '../stores/chosen-entry'

export const chooseEntry = (id: string | undefined) => useChosenEntry.setState({ chosen: id })
