import { renameProfile as renameInList } from '../logic/profile-list'
import { readList, writeList } from './stored-list'

export function renameProfile(id: string, name: string) {
  writeList(renameInList(readList()!, id, name))
}
