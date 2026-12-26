import type { NewName } from '@/shared/names/new-name'
import {
  namedMarkers,
  newNamesOf,
  readSlots,
  wordsOf,
  type Lists,
  type Piece,
  type TypingName,
} from './read-pieces'

type Marker = 'person' | 'tag' | 'event' | 'shop'

/** Those of one marker among the words of the More cell, where each name is one word, and the rest. */
export function takeMarked(
  text: string,
  marker: Marker,
  lists: Parameters<typeof readMarkerCell>[2],
) {
  const { prefix } = namedMarkers.find(({ kind }) => kind === marker)!
  const words = text.split(/\s+/).filter(Boolean)
  const marked = words.filter((word) => word.startsWith(prefix))
  return {
    ...readMarkerCell(marked.join(' '), marker, lists),
    rest: words.filter((word) => !marked.includes(word)).join(' '),
  }
}

const only: Record<Marker, string> = {
  person: 'Only @ people go here.',
  tag: 'Only # tags go here.',
  event: 'Only ^ events go here.',
  shop: 'Only shop: goes here.',
}

/**
 * What a grid cell or a details row of one marker holds, read as the line reads it, so a cell and
 * the line never disagree. Each id once, in the order typed, and `newNames` for those the list does
 * not have. A piece of any other kind is refused.
 * `typing` is the name at the end, which the suggestions are for, whatever its list.
 */
export function readMarkerCell(
  text: string,
  marker: Marker,
  lists: Omit<Lists, 'categories' | 'wallets'>,
): { ids: string[]; newNames: NewName[]; reason?: string; typing?: TypingName } {
  const { prefix } = namedMarkers.find(({ kind }) => kind === marker)!
  // Dates are not read here, so any day will do for the words that look like one.
  const { slots, typing } = readSlots(
    text,
    wordsOf(text),
    { ...lists, categories: [], wallets: [] },
    '',
  )
  const found: Piece[] = []
  const ids = new Set<string>()
  const read = () => ({ ids: [...ids], newNames: newNamesOf(found), typing })
  const refused = (reason: string) => ({ ...read(), reason })
  for (const slot of slots) {
    if ('text' in slot) {
      return refused(only[marker])
    }
    for (const piece of slot) {
      if (piece.kind !== marker) {
        const hasPrefix = text.startsWith(prefix, piece.start)
        return refused(hasPrefix && piece.kind === 'unreadable' ? piece.reason : only[marker])
      }
      found.push(piece)
      ids.add(piece.id)
    }
  }
  const oneOnly = (marker === 'event' || marker === 'shop') && ids.size > 1
  return oneOnly ? refused(`Only one ${marker} goes here.`) : read()
}
