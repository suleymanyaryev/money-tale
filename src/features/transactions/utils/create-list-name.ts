import { addEvent } from '@/db/events'
import { addItem } from '@/db/items'
import { addPerson } from '@/db/people'
import { addProduct } from '@/db/products'
import { addShop } from '@/db/shops'
import { addTag } from '@/db/tags'
import { addUnit } from '@/db/units'
import { createdOrRefused } from '@/shared/errors/created-or-refused'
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
  createdOrRefused(() => adders[list](name), `could not create the ${list}`)

export const createProduct = (name: string, itemId: string) =>
  createdOrRefused(() => addProduct({ name, itemId }), 'could not create the product')
