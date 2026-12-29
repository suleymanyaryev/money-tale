import { useChosenPerson } from '../stores/chosen-person'

export const choosePerson = (id: string | undefined) => useChosenPerson.setState({ chosen: id })
