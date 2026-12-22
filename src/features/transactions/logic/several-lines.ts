import type { QuickLineReading, TransactionLine } from './quick-line'

export function lineAt(text: string, cursor: number) {
  const start = text.slice(0, cursor).lastIndexOf('\n') + 1
  const breakAt = text.indexOf('\n', cursor)
  const end = breakAt === -1 ? text.length : breakAt
  return { start, end, text: text.slice(start, end) }
}

export async function enterLines(
  text: string,
  read: (line: string) => Pick<QuickLineReading, 'draft' | 'cannotSave'>,
  /** Saves one line, or returns why it is refused. */
  enter: (line: TransactionLine) => Promise<string | undefined>,
) {
  const saved: TransactionLine[] = []
  const left: { text: string; reason: string }[] = []
  for (const line of text.split('\n')) {
    if (line.trim() === '') {
      continue
    }
    const { draft, cannotSave } = read(line)
    // One after the other, because the order of saving is the order of the rows.
    const reason = draft ? await enter(draft) : cannotSave
    if (reason) {
      left.push({ text: line, reason })
    } else if (draft) {
      saved.push(draft)
    }
  }
  return { saved, left }
}
