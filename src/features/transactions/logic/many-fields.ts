import { isBuiltInCategory } from '@/shared/category/built-in-categories'
import { untypedCategories } from './category-by-name'
import { isRealDay } from './days'
import type { FilterLists, NamedField } from './filters'
import { readPeriod } from './period'

/** What can be changed for many, in the order it is offered. */
export type ManyField =
  | 'category'
  | 'wallet'
  | 'item'
  | 'date'
  | 'event'
  | 'shop'
  | 'period'
  | 'note'
  | 'finish'
  | 'add tag'
  | 'remove tag'
  | 'add person'
  | 'remove person'

/** Stands in the message with the number of changed transactions, or without when none was. */
export interface ChangeTexts {
  done: string
  already: string
}

type NameKey =
  | 'categoryId'
  | 'walletId'
  | 'itemId'
  | 'eventId'
  | 'shopId'
  | 'addTagId'
  | 'removeTagId'
  | 'addPersonId'
  | 'removePersonId'

interface FieldOfMany extends ChangeTexts {
  label: string
  /** For a field that takes a name: the list it is in, and what is given its id. */
  named?: { list: NamedField; key: NameKey }
  /** For a field that can be emptied. */
  empty?: ChangeTexts & {
    label: string
    change:
      | { itemId: null }
      | { eventId: null }
      | { shopId: null }
      | { periodStart: null; periodEnd: null }
      | { note: '' }
  }
}

export const manyFields: Record<ManyField, FieldOfMany> = {
  category: {
    label: 'Category',
    named: { list: 'category', key: 'categoryId' },
    done: 'Category changed on',
    already: 'They have this category already.',
  },
  wallet: {
    label: 'Wallet',
    named: { list: 'wallet', key: 'walletId' },
    done: 'Wallet changed on',
    already: 'They are in this wallet already.',
  },
  item: {
    label: 'Item',
    named: { list: 'item', key: 'itemId' },
    done: 'Item changed on',
    already: 'They have this item already.',
    empty: {
      label: 'Empty the item',
      change: { itemId: null },
      done: 'Item emptied on',
      already: 'None of them has an item.',
    },
  },
  date: {
    label: 'Date',
    done: 'Date changed on',
    already: 'They have this date already.',
  },
  event: {
    label: 'Event',
    named: { list: 'event', key: 'eventId' },
    done: 'Event changed on',
    already: 'They have this event already.',
    empty: {
      label: 'Empty the event',
      change: { eventId: null },
      done: 'Event emptied on',
      already: 'None of them has an event.',
    },
  },
  shop: {
    label: 'Shop',
    named: { list: 'shop', key: 'shopId' },
    done: 'Shop changed on',
    already: 'They have this shop already.',
    empty: {
      label: 'Empty the shop',
      change: { shopId: null },
      done: 'Shop emptied on',
      already: 'None of them has a shop.',
    },
  },
  period: {
    label: 'Period',
    done: 'Period changed on',
    already: 'They have this period already.',
    empty: {
      label: 'Empty the period',
      change: { periodStart: null, periodEnd: null },
      done: 'Period emptied on',
      already: 'None of them has a period.',
    },
  },
  note: {
    label: 'Note',
    done: 'Note changed on',
    already: 'They have this note already.',
    empty: {
      label: 'Empty the note',
      change: { note: '' },
      done: 'Note emptied on',
      already: 'None of them has a note.',
    },
  },
  finish: {
    label: 'To finish',
    done: '“To finish” changed on',
    already: 'Their “to finish” mark is like this already.',
  },
  'add tag': {
    label: 'Add a tag',
    named: { list: 'tag', key: 'addTagId' },
    done: 'Tag added to',
    already: 'They have this tag already.',
  },
  'remove tag': {
    label: 'Remove a tag',
    named: { list: 'tag', key: 'removeTagId' },
    done: 'Tag removed from',
    already: 'None of them has this tag.',
  },
  'add person': {
    label: 'Add a person',
    named: { list: 'person', key: 'addPersonId' },
    done: 'Person added to',
    already: 'They have this person already.',
  },
  'remove person': {
    label: 'Remove a person',
    named: { list: 'person', key: 'removePersonId' },
    done: 'Person removed from',
    already: 'None of them has this person.',
  },
}

interface Archivable {
  id: string
  name: string
  archived: number
}
interface Category extends Archivable {
  kind: 'expense' | 'income' | null
  parent_id: string | null
}

export interface ManyLists extends FilterLists {
  category: Category[]
  wallet: Archivable[]
}

/** A category that shares its name with another says what tells them apart. Other names are unique. */
export function pickableNames(list: NamedField, lists: ManyLists): { id: string; name: string }[] {
  if (list === 'category') {
    const pickable = lists.category.filter(
      ({ id, archived }) => !archived && untypedCategories[id] === undefined,
    )
    const named = Map.groupBy(pickable, ({ name }) => name.toLowerCase())
    return pickable.map((category) => {
      const { id, name } = category
      const isShared = named.get(name.toLowerCase())!.length > 1
      return { id, name: isShared ? `${name} (${placeOf(category, lists.category)})` : name }
    })
  }
  const names = list === 'wallet' ? lists.wallet.filter(({ archived }) => !archived) : lists[list]
  return names.map(({ id, name }) => ({ id, name }))
}

function placeOf({ id, kind, parent_id: parentId }: Category, categories: Category[]) {
  if (isBuiltInCategory(id)) {
    return 'built in'
  }
  const parent = categories.find((category) => category.id === parentId)
  return parent ? `${parent.name}, ${kind}` : kind
}

/** What is in the value field. */
export interface TypedValue {
  text: string
  /** Of a name that was picked, as a name alone may be of two. */
  pickedId?: string
}

type Given =
  | Partial<Record<NameKey, string>>
  | { date: string }
  | { periodStart: string; periodEnd: string }
  | { note: string }
  | { toFinish: boolean }
type ManyReading = { change: Given; reason?: undefined } | { change?: undefined; reason: string }

/** Undefined for no name, and for one that two have. */
function idOfName(names: { id: string; name: string }[], typed: string) {
  const named = names.filter(({ name }) => name.toLowerCase() === typed.toLowerCase())
  return named.length === 1 ? named[0]?.id : undefined
}

/** Undefined while the text is no value yet. */
export function readManyChange(
  field: ManyField,
  { text, pickedId }: TypedValue,
  lists: ManyLists,
): ManyReading | undefined {
  const typed = text.trim()
  const { named } = manyFields[field]
  if (!typed) {
    return
  }
  if (named) {
    const id = pickedId ?? idOfName(pickableNames(named.list, lists), typed)
    return id === undefined ? undefined : { change: { [named.key]: id } }
  }
  if (field === 'date') {
    return isRealDay(typed) ? { change: { date: typed } } : undefined
  }
  if (field === 'period') {
    const read = readPeriod(typed)
    return read.ok ? { change: read.period } : { reason: read.reason }
  }
  return { change: field === 'note' ? { note: typed } : { toFinish: typed === 'yes' } }
}
