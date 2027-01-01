import { saveItem } from '@/db/items'
import type { ItemDraft } from '../logic/item-form'
import { useChosenItem } from '../stores/chosen-item'

/** Chooses the new item, unless its form was left while the write ran. */
export async function addNewItem(draft: ItemDraft) {
  const { newForm } = useChosenItem.getState()
  const id = await saveItem(draft)
  const now = useChosenItem.getState()
  if (now.chosen === 'new' && now.newForm === newForm) {
    useChosenItem.setState({ chosen: id, added: { id, parentId: draft.parentId ?? undefined } })
  }
}
