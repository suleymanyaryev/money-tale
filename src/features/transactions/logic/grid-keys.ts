import { matchesShortcut, type PaneKey } from '@/shared/commands/shortcut'
import type { KeyPress } from './key-press'

export interface GridState {
  row: number
  col: number
  editing: boolean
}

type GridMove = { row: number; col: number }

export type GridAction =
  | { kind: 'cancel' }
  | { kind: 'select'; to: GridMove }
  /** With `text` the cell is cleared and retyped. */
  | { kind: 'edit'; text?: string }
  | { kind: 'keep'; to: GridMove }

interface Size {
  rows: number
  /** The columns the keys walk, left to right, by their index in the grid's fields. */
  cols: number[]
}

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
    return { kind: 'keep', to: { row: Math.min(size.rows - 1, row + 1), col } }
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

const edits: [PaneKey, GridAction][] = [
  ['enter', { kind: 'edit' }],
  ['i', { kind: 'edit' }],
  ['backspace', { kind: 'edit', text: '' }],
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
    return {
      kind: 'select',
      to: {
        row: Math.min(size.rows - 1, Math.max(0, row + down)),
        col: size.cols[size.cols.indexOf(col) + right] ?? col,
      },
    }
  }
  return /^\d$/.test(press.key)
    ? { kind: 'edit', text: press.key }
    : edits.find(([key]) => matchesShortcut(press, key))?.[1]
}

function nextField(row: number, col: number, { rows, cols }: Size): GridMove {
  const next = cols[cols.indexOf(col) + 1]
  if (next !== undefined) {
    return { row, col: next }
  }
  return row + 1 < rows ? { row: row + 1, col: cols[0]! } : { row, col }
}

function previousField(row: number, col: number, { cols }: Size): GridMove {
  const previous = cols[cols.indexOf(col) - 1]
  if (previous !== undefined) {
    return { row, col: previous }
  }
  return row > 0 ? { row: row - 1, col: cols.at(-1)! } : { row, col }
}
