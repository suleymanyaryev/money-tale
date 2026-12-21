import { addItem } from '@/db/items'
import { addPerson } from '@/db/people'
import { IntegrityError } from '@/shared/errors/integrity-error'

const adders = { item: addItem, person: addPerson }

/** Makes the entry that "Create …" offered, in the list the name is typed for. */
export async function createName(
  list: keyof typeof adders,
  name: string,
): Promise<{ id: string } | { refusal: string }> {
  try {
    return await adders[list](name)
  } catch (error) {
    if (error instanceof IntegrityError) {
      return { refusal: error.message }
    }
    console.error(`Could not create the ${list}`, error)
    return { refusal: `Could not create the ${list}.` }
  }
}
