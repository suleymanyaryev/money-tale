import { addEvent } from '@/db/events'
import { addItem } from '@/db/items'
import { addPerson } from '@/db/people'
import { addProduct } from '@/db/products'
import { addShop } from '@/db/shops'
import { addTag } from '@/db/tags'
import { addUnit } from '@/db/units'
import { refusalOf } from '@/shared/errors/refusal-of'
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
  let created = { id: '' }
  const refusal = await refusalOf(async () => {
    created = await add()
  }, `could not create the ${noun}`)
  return refusal === undefined ? created : { refusal }
}
