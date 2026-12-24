import type { QuickLineReading } from './quick-line'
import type { TransactionLine } from './read-ordinary-line'
import type { TransferLine } from './read-transfer'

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
  const left: { text: string; reason: string }[] = []
  for (const line of text.split('\n')) {
    if (line.trim() === '') {
      continue
    }
    const { draft: transaction, transferDraft, cannotSave } = read(line)
    const draft = transaction ?? transferDraft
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
