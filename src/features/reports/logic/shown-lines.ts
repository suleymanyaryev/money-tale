import type { CategoryLine, ParentLine } from './category-lines'

export interface ShownLine {
  line: CategoryLine
  /** The key of the parent it is listed under. */
  parentKey: string | undefined
  /** Undefined for a line with nothing under it. */
  isOpen: boolean | undefined
}

/** The rows of a list: each parent, and after an open one its children. */
export const shownLines = (lines: ParentLine[], open: ReadonlySet<string>) =>
  lines.flatMap((line): ShownLine[] => {
    const isOpen = line.children.length > 0 ? open.has(line.key) : undefined
    return [
      { line, parentKey: undefined, isOpen },
      ...(isOpen ? line.children : []).map((child) => ({
        line: child,
        parentKey: line.key,
        isOpen: undefined,
      })),
    ]
  })
