import type { QuickLineReading } from './quick-line'
import type { TransactionLine } from './read-ordinary-line'
import type { TransferLine } from './read-transfer'
import { createdTexts } from './typed-name'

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

/** What the quick line says after an entering. Nothing for one saved line with nothing to tell. */
export function enteredResult({ saved, left }: Awaited<ReturnType<typeof enterLines>>) {
  const several = saved.length + left.length > 1
  const created = createdTexts(saved, several)
  const [firstLeft] = left
  if (several) {
    const counts = [
      `${saved.length} saved`,
      ...(firstLeft ? [`${left.length} left`] : []),
      ...created,
    ].join(', ')
    return { text: firstLeft ? `${counts}. ${firstLeft.reason}` : counts, refused: left.length > 0 }
  }
  if (firstLeft) {
    return { text: `Nothing saved. ${firstLeft.reason}`, refused: true }
  }
  return created.length > 0
    ? { text: `Saved. ${created.join(', ').replace('n', 'N')}`, refused: false }
    : undefined
}
