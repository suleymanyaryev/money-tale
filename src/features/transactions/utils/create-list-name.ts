import { addEvent } from '@/db/events'
import { addItem } from '@/db/items'
import { addPerson } from '@/db/people'
import { addProduct } from '@/db/products'
import { addShop } from '@/db/shops'
import { addTag } from '@/db/tags'
import { addUnit } from '@/db/units'
import { IntegrityError } from '@/shared/errors/integrity-error'
import type { CreatableList } from '../logic/suggestions'

const adders = {
  item: addItem,
  person: addPerson,
  tag: addTag,
  event: addEvent,
  shop: addShop,
  unit: addUnit,
}

/** Makes the entry that "Create …" offered, in the list the name is typed for. */
export const createListName = (list: CreatableList, name: string) =>
  createdOrRefused(list, () => adders[list](name))

export const createProduct = (name: string, itemId: string) =>
  createdOrRefused('product', () => addProduct({ name, itemId }))

async function createdOrRefused(
  noun: string,
  add: () => Promise<{ id: string }>,
): Promise<{ id: string } | { refusal: string }> {
  try {
    return await add()
  } catch (error) {
    if (error instanceof IntegrityError) {
      return { refusal: error.message }
    }
    console.error(`Could not create the ${noun}`, error)
    return { refusal: `Could not create the ${noun}.` }
  }
}
