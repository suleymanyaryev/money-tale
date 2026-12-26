import { debtCategory } from '@/shared/category/built-in-categories'
import type { NewName } from '@/shared/names/new-name'
import { oneWord } from '@/shared/names/one-word'
import { categoryByName, untypedCategories, type TypedCategory } from './category-by-name'

export const byName = <T extends { name: string }>(list: T[], typed: string) =>
  list.find(({ name }) => name.toLowerCase() === typed.toLowerCase())

/**
 * A category or a wallet: by its whole name, or else by a start that fits only one of those that
 * can be typed. `written` is the piece as typed, for the reason when it fits more than one.
 */
export function byNameOrStart<T extends { id: string; name: string }>(
  list: T[],
  typed: string,
  written: string,
  {
    whole = byName,
    canStart = () => true,
  }: {
    whole?: (list: T[], name: string) => T | undefined
    canStart?: (found: T) => boolean
  } = {},
): { found?: T; reason?: string } {
  const named = whole(list, typed)
  if (named) {
    return { found: named }
  }
  const starting = new Map(
    list
      .filter(({ name }) => name.toLowerCase().startsWith(typed.toLowerCase()))
      .map(({ name }) => [name.toLowerCase(), whole(list, name)!]),
  )
  const found = [...starting.values()].filter((one) => canStart(one))
  if (found.length < 2) {
    return { found: found[0] }
  }
  const names = found.map(({ name }) => name)
  return { reason: `${written} is ${names.slice(0, -1).join(', ')} or ${names.at(-1)}.` }
}

/**
 * A category or a wallet typed in a line or a cell, never new. `written` is the piece as typed.
 * `debt` is given where Debt can be typed, and lets a start find it only where the line can be one.
 */
export function typedCategoryOrWallet(
  kind: 'category' | 'wallet',
  /** The active ones. */
  list: TypedCategory[],
  name: string,
  written: string,
  debt?: { byStart: boolean },
): { id: string; reason?: undefined } | { id?: undefined; reason: string } {
  const isCategory = kind === 'category'
  const refusalOf = (id: string) =>
    debt && id === debtCategory.id ? undefined : untypedCategories[id]
  const { found, reason } = byNameOrStart(
    list,
    name,
    written,
    isCategory
      ? {
          whole: categoryByName,
          canStart: ({ id }) =>
            !refusalOf(id) && (id !== debtCategory.id || debt?.byStart === true),
        }
      : {},
  )
  if (!found) {
    const unknown = isCategory
      ? `No category “${name}”. Categories are added on the Categories page.`
      : `No wallet “${name}”.`
    return { reason: reason ?? unknown }
  }
  if (found.path !== undefined && found.path.toLowerCase() !== name.toLowerCase()) {
    return { reason: sharedNameReason(found.name, list, written.startsWith('/')) }
  }
  const refusal = isCategory ? refusalOf(found.id) : undefined
  return refusal ? { reason: refusal } : { id: found.id }
}

function sharedNameReason(name: string, list: TypedCategory[], inLine: boolean) {
  const paths = list
    .filter((one) => one.path !== undefined && one.name.toLowerCase() === name.toLowerCase())
    .map(({ path }) => (inLine ? `/${oneWord(path!)}` : path!))
  return `Several categories are named “${name}”: ${paths.slice(0, -1).join(', ')} or ${paths.at(-1)}.`
}

/** The same name in the same list, whatever its case, gets one id. */
export const newName = (list: NewName['list'], name: string): NewName => ({
  list,
  name,
  id: `new:${list}:${name.toLowerCase()}`,
})

export const hasLetter = (text: string) => /\p{L}/u.test(text)

const aName = {
  item: 'An item',
  person: 'A person',
  tag: 'A tag',
  event: 'An event',
  shop: 'A shop',
}

/** Why a name that its list does not have is not made. */
export function newNameRefusal(list: NewName['list'], name: string) {
  if (list === 'item') {
    if (!hasLetter(name)) {
      return `${aName.item} name needs a letter.`
    }
    return name.includes('_') ? `${aName.item} name cannot have _ in it. Use a space.` : undefined
  }
  // `-name` drops a name of a receipt, so an event or a shop typed like that is a slip.
  if ((list === 'event' || list === 'shop') && name.startsWith('-')) {
    return `No ${list} “${name}”, and a new ${list} name cannot start with -.`
  }
  return /[\p{L}\p{N}]/u.test(name) ? undefined : `${aName[list]} name needs a letter or a digit.`
}

/** Left out of a line or a change that makes no name. */
export const newNamesField = (newNames: NewName[]) =>
  newNames.length > 0 ? { newNames } : undefined

const plurals = { item: 'items', person: 'people', tag: 'tags', event: 'events', shop: 'shops' }

/** What the saved lines created: each name as "new item pota", or counted as "7 new items". */
export function createdTexts(lines: { newNames?: NewName[] }[], counted: boolean) {
  const all = lines.flatMap(({ newNames = [] }) => newNames)
  const created = [...new Map(all.map((one) => [one.id, one])).values()]
  if (!counted) {
    return created.map(({ list, name }) => `new ${list} ${name}`)
  }
  return Object.entries(plurals).flatMap(([list, plural]) => {
    const count = created.filter((one) => one.list === list).length
    const noun = count === 1 ? list : plural
    return count === 0 ? [] : `${count} new ${noun}`
  })
}

/** "New item pota, new tag trip", opening with a capital. Empty when nothing was created. */
export const createdSentence = (lines: { newNames?: NewName[] }[]) =>
  createdTexts(lines, false).join(', ').replace('n', 'N')
