import { matchesShortcut } from '@/shared/commands/shortcut'

export interface GridState {
  row: number
  col: number
  editing: boolean
}

export type GridMove = 'quick-line' | { row: number; col: number }

export type GridAction =
  | { kind: 'cancel' }
  | { kind: 'delete' }
  | { kind: 'undo' }
  /** The key is the grid's, and does nothing. */
  | { kind: 'ignore' }
  | { kind: 'select'; to: GridMove }
  /** With `text` the cell is cleared and retyped. */
  | { kind: 'edit'; text?: string }
  | { kind: 'keep'; to: GridMove }

type KeyPress = Pick<KeyboardEvent, 'key' | 'code' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>

interface Size {
  rows: number
  cols: number
}

/** What a key does in the grid, or undefined when it is not the grid's. */
export function gridKey(
  { row, col, editing }: GridState,
  press: KeyPress,
  size: Size,
): GridAction | undefined {
  if (press.metaKey || press.ctrlKey || press.altKey) {
    return undefined
  }
  return editing ? editingKey(row, col, press, size) : selectedKey(row, col, press, size)
}

function editingKey(row: number, col: number, press: KeyPress, size: Size): GridAction | undefined {
  if (matchesShortcut(press, 'escape')) {
    return { kind: 'cancel' }
  }
  if (matchesShortcut(press, 'enter')) {
    return { kind: 'keep', to: row + 1 < size.rows ? { row: row + 1, col } : 'quick-line' }
  }
  if (matchesShortcut(press, 'tab')) {
    const to = press.shiftKey ? previousField(row, col, size) : nextField(row, col, size)
    return { kind: 'keep', to }
  }
  return undefined
}

const moves = [
  { keys: ['arrowright', 'l'], by: [0, 1] },
  { keys: ['arrowleft', 'h'], by: [0, -1] },
  { keys: ['arrowdown', 'j'], by: [1, 0] },
  { keys: ['arrowup', 'k'], by: [-1, 0] },
] as const

const edits: [string, GridAction][] = [
  ['enter', { kind: 'edit' }],
  ['i', { kind: 'edit' }],
  ['backspace', { kind: 'edit', text: '' }],
  ['escape', { kind: 'select', to: 'quick-line' }],
  ['d', { kind: 'delete' }],
  ['u', { kind: 'undo' }],
]

function selectedKey(
  row: number,
  col: number,
  press: KeyPress,
  size: Size,
): GridAction | undefined {
  const move = moves.find(({ keys }) => keys.some((key) => matchesShortcut(press, key)))
  if (move) {
    const [down, right] = move.by
    if (row + down >= size.rows) {
      return { kind: 'select', to: 'quick-line' }
    }
    return {
      kind: 'select',
      to: {
        row: Math.max(0, row + down),
        col: Math.min(size.cols - 1, Math.max(0, col + right)),
      },
    }
  }
  if (/^\d$/.test(press.key)) {
    return { kind: 'edit', text: press.key }
  }
  const found = edits.find(([key]) => matchesShortcut(press, key))
  if (found) {
    return found[1]
  }
  // A letter must not reach the app's section shortcuts, so it is taken and does nothing.
  return /^\p{L}$/u.test(press.key) ? { kind: 'ignore' } : undefined
}

function nextField(row: number, col: number, size: Size): GridMove {
  if (col + 1 < size.cols) {
    return { row, col: col + 1 }
  }
  return row + 1 < size.rows ? { row: row + 1, col: 0 } : 'quick-line'
}

function previousField(row: number, col: number, size: Size): GridMove {
  if (col > 0) {
    return { row, col: col - 1 }
  }
  return row > 0 ? { row: row - 1, col: size.cols - 1 } : { row, col }
}
