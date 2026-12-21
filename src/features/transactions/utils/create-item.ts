import { addItem } from '@/db/items'
import { IntegrityError } from '@/db/integrity'

/** Makes the item. Returns why it was not made, if so. */
export async function createItem(name: string) {
  try {
    await addItem(name)
  } catch (error) {
    if (error instanceof IntegrityError) {
      return error.message
    }
    console.error('Could not create the item', error)
    return 'Could not create the item.'
  }
}
