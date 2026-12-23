import { meantAs } from './meant-as'
import type { Piece, TypingName } from './read-pieces'

const allowed = new Set(['person', 'category', 'original amount'])
const suggested = new Set<TypingName['list']>(['category', 'person', 'wallet', 'tag'])

/** The pieces of a line in the category Debt, with each one it never has marked. */
export function readDebt(
  text: string,
  { pieces, typing }: { pieces: Piece[]; typing: TypingName | undefined },
  onReceipt: boolean,
) {
  function reasonAgainst(piece: Piece) {
    // The other pieces are fine once the receipt is closed, or their line has another category.
    if (onReceipt) {
      return piece.kind === 'category'
        ? 'A receipt holds only what was bought. Close it to type a debt.'
        : undefined
    }
    const word = text.slice(piece.start, piece.end)
    if (word === '-' || word === '+') {
      return 'Put the sign straight before the amount, such as -500.'
    }
    const meant = meantAs(word)
    return meant && !allowed.has(meant) ? `A debt transaction has no ${meant}.` : undefined
  }
  return {
    pieces: pieces.map((piece): Piece => {
      const reason = reasonAgainst(piece)
      return reason ? { kind: 'unreadable', start: piece.start, end: piece.end, reason } : piece
    }),
    // A name of any other list is refused, so none is suggested or made for it.
    typing: typing && suggested.has(typing.list) ? typing : undefined,
  }
}

export function missingOnDebt(direction: 'in' | 'out' | undefined, personIds: string[]) {
  if (!direction) {
    return 'Add a sign: -500 is money out, +500 is money in'
  }
  if (personIds.length === 0) {
    return 'Add a person, such as @ali'
  }
  return personIds.length > 1 ? 'A debt transaction has one person' : undefined
}
