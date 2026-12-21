import { addItem } from '@/db/items'
import { IntegrityError } from '@/db/integrity'

export async function createItem(name: string): Promise<{ id: string } | { refusal: string }> {
  try {
    return await addItem(name)
  } catch (error) {
    if (error instanceof IntegrityError) {
      return { refusal: error.message }
    }
    console.error('Could not create the item', error)
    return { refusal: 'Could not create the item.' }
  }
}
