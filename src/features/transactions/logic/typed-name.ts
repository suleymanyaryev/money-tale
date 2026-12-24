import type { NewName } from '@/shared/names/new-name'

/** By its whole name, ignoring case. */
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

/** The same name in the same list, whatever its case, gets one id. */
export const newName = (list: NewName['list'], name: string): NewName => ({
  list,
  name,
  id: `new:${list}:${name.toLowerCase()}`,
})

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
