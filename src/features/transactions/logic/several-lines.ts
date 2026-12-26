import type { QuickLineReading } from './quick-line'
import type { TransactionLine } from './read-ordinary-line'
import type { TransferLine } from './read-transfer'
import { createdSentence, createdTexts } from './typed-name'

export function lineAt(text: string, cursor: number) {
  const start = text.slice(0, cursor).lastIndexOf('\n') + 1
  const breakAt = text.indexOf('\n', cursor)
  const end = breakAt === -1 ? text.length : breakAt
  return { start, end, text: text.slice(start, end) }
}

export async function enterLines(
  text: string,
  read: (line: string) => Pick<QuickLineReading, 'draft' | 'transferDraft' | 'cannotSave'>,
  /** Saves one line, or returns why it is refused. */
  enter: (line: TransactionLine | TransferLine) => Promise<string | undefined>,
) {
  const saved: (TransactionLine | TransferLine)[] = []
  const left: { text: string; reason: string; refusedOnSave: boolean }[] = []
  for (const line of text.split('\n')) {
    if (line.trim() === '') {
      continue
    }
    const { draft: transaction, transferDraft, cannotSave } = read(line)
    const draft = transaction ?? transferDraft
    // One after the other, because the order of saving is the order of the rows.
    const reason = draft ? await enter(draft) : cannotSave
    if (reason) {
      left.push({ text: line, reason, refusedOnSave: draft !== undefined })
    } else if (draft) {
      saved.push(draft)
    }
  }
  return { saved, left }
}

export interface EnteredResult {
  text: string
  /** Apart from the text, as it is left out after a word that cannot be read. */
  why?: string
  refused: boolean
}

/** What the quick line says after an entering. Nothing for one saved line with nothing to tell. */
export function enteredResult(
  { saved, left }: Awaited<ReturnType<typeof enterLines>>,
  hasUnreadableWord: boolean,
): EnteredResult | undefined {
  const several = saved.length + left.length > 1
  const [firstLeft] = left
  // What a line lacks is a sentence of its own. A reason why saving refused it is not.
  const joint = firstLeft?.refusedOnSave ? ':' : '.'
  const why = firstLeft && !hasUnreadableWord ? `${joint} ${firstLeft.reason}` : ''
  if (several) {
    const counts = [
      `${saved.length} saved`,
      ...(firstLeft ? [`${left.length} left`] : []),
      ...createdTexts(saved, true),
    ].join(', ')
    return { text: counts, why, refused: left.length > 0 }
  }
  if (firstLeft) {
    return { text: 'Nothing saved', why, refused: true }
  }
  const created = createdSentence(saved)
  return created ? { text: `Saved. ${created}`, refused: false } : undefined
}

interface ReadLine {
  text: string
  reading: Pick<QuickLineReading, 'pieces' | 'draft' | 'transferDraft'>
}

/** The lines that Enter would leave for what they say, by their place in the text. No line is being typed in a text that an entering left. */
export function marksOf(lines: ReadLine[], cursorLine: number | undefined) {
  return lines.flatMap(({ text, reading }, line) => {
    const pieces = reading.pieces.flatMap(({ kind, start, end }) =>
      kind === 'unreadable' ? { start, end } : [],
    )
    // Nearly every line lacks its amount while it is typed.
    const lacks =
      line !== cursorLine && text.trim() !== '' && !reading.draft && !reading.transferDraft
    return lacks || pieces.length > 0 ? { line, text, pieces } : []
  })
}

/** What the hint text says while several lines are typed and some of them are marked. */
export function staysText(lines: ReadLine[], marks: ReturnType<typeof marksOf>) {
  if (marks.length === 0 || lines.filter(({ text }) => text.trim() !== '').length < 2) {
    return undefined
  }
  const saves = lines.filter(({ reading }) => reading.draft ?? reading.transferDraft).length
  const numbers = marks
    .map(({ line }) => line + 1)
    .join(', ')
    .replace(/, (\d+)$/, ' and $1')
  const named = marks.length > 1 ? `lines ${numbers}` : `line ${numbers}`
  const stay = marks.length > 3 ? `${marks.length} lines` : named
  return `Enter saves ${saves === 0 ? 'no' : saves} line${saves > 1 ? 's' : ''} · ${stay} will stay`
}

/** Reads every line of a text. A key press changes one line, so the readings of the others are kept from the call before. */
export function lineReader<Reading>(read: (line: string) => Reading) {
  let known = new Map<string, Reading>()
  return (text: string) => {
    const before = known
    known = new Map()
    return text.split('\n').map((line) => {
      const reading = known.get(line) ?? before.get(line) ?? read(line)
      known.set(line, reading)
      return { text: line, reading }
    })
  }
}
