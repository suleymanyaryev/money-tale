/** As a shop's receipts print it, whatever the case and the spaces the reader gave. */
const folded = (printed: string) => printed.trim().replaceAll(/\s+/g, ' ').toLowerCase()

/** One letter changed, missing or added. */
function isOneLetterApart(one: string[], other: string[]) {
  const [longer, shorter] = one.length < other.length ? [other, one] : [one, other]
  const at = longer.findIndex((letter, index) => letter !== shorter[index])
  const rest = shorter.slice(longer.length === shorter.length ? at + 1 : at)
  return longer.slice(at + 1).join('') === rest.join('')
}

const shortestStart = 6

const isCutShort = (one: string[], other: string[]) =>
  Math.min(one.length, other.length) >= shortestStart &&
  (one.join('').startsWith(other.join('')) || other.join('').startsWith(one.join('')))

/** `earlier` is newest first, and the newest of the same text wins, or else the newest near one. */
export function earlierLine<T extends { printedText: string }>(
  printed: string,
  earlier: T[],
): { line: T; isNear: boolean } | undefined {
  const text = folded(printed)
  const same = earlier.find(({ printedText }) => folded(printedText) === text)
  if (same) {
    return { line: same, isNear: false }
  }
  const letters = [...text]
  const near = earlier.find(({ printedText }) => {
    const others = [...folded(printedText)]
    return isOneLetterApart(letters, others) || isCutShort(letters, others)
  })
  return near && { line: near, isNear: true }
}
