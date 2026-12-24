import {
  namedMarkers,
  readSlots,
  wordsOf,
  type Lists,
  type Piece,
  type TypingName,
} from './read-pieces'

type Marker = 'person' | 'tag' | 'event' | 'shop'

const only: Record<Marker, string> = {
  person: 'Only @ people go here.',
  tag: 'Only # tags go here.',
  event: 'Only ^ events go here.',
  shop: 'Only shop: goes here.',
}

function whyRefused(piece: Piece, marker: Marker, hasPrefix: boolean) {
  // A cell makes a name only when "Create …" is taken.
  if ('newName' in piece && piece.newName?.list === marker) {
    return `No ${marker} “${piece.newName.name}”. Pick one, or choose Create …`
  }
  return hasPrefix && piece.kind === 'unreadable' ? piece.reason : only[marker]
}

/**
 * What a grid cell or a details row of one marker holds, read as the line reads it, so a cell and
 * the line never disagree. Each id once, in the order typed. A piece of any other kind is refused.
 * `typing` is the name at the end, which the suggestions are for, whatever its list.
 */
export function readMarkerCell(
  text: string,
  marker: Marker,
  lists: Omit<Lists, 'categories' | 'wallets'>,
): { ids: string[]; reason?: string; typing?: TypingName } {
  const { prefix } = namedMarkers.find(({ kind }) => kind === marker)!
  // Dates are not read here, so any day will do for the words that look like one.
  const { slots, typing } = readSlots(
    text,
    wordsOf(text),
    { ...lists, categories: [], wallets: [] },
    '',
  )
  const ids = new Set<string>()
  const refused = (reason: string) => ({ ids: [...ids], reason, typing })
  for (const slot of slots) {
    if ('text' in slot) {
      return refused(only[marker])
    }
    for (const piece of slot) {
      if (piece.kind !== marker || piece.newName) {
        return refused(whyRefused(piece, marker, text.startsWith(prefix, piece.start)))
      }
      ids.add(piece.id)
    }
  }
  const oneOnly = (marker === 'event' || marker === 'shop') && ids.size > 1
  return oneOnly ? refused(`Only one ${marker} goes here.`) : { ids: [...ids], typing }
}
