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
  /** Of each row, the columns the keys walk, left to right, by their index in the grid's fields. */
  cols: number[][]
}

/** Passes over a row that has nothing to edit in the column. */
function verticalMove(row: number, col: number, by: 1 | -1, { cols }: Size): GridMove {
  const able = cols.flatMap((shown, at) => (shown.includes(col) ? at : []))
  const to = by === 1 ? able.find((at) => at > row) : able.findLast((at) => at < row)
  return { row: to ?? row, col }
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
    return { kind: 'keep', to: verticalMove(row, col, 1, size) }
  }
  if (matchesShortcut(press, 'tab')) {
    const to = press.shiftKey ? previousField(row, col, size) : nextField(row, col, size)
    return { kind: 'keep', to }
  }
  return undefined
}

const moves = [
  { keys: ['arrowright', 'l'], by: 1, isVertical: false },
  { keys: ['arrowleft', 'h'], by: -1, isVertical: false },
  { keys: ['arrowdown', 'j'], by: 1, isVertical: true },
  { keys: ['arrowup', 'k'], by: -1, isVertical: true },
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
    const cols = size.cols[row]!
    return {
      kind: 'select',
      to: move.isVertical
        ? verticalMove(row, col, move.by, size)
        : { row, col: cols[cols.indexOf(col) + move.by] ?? col },
    }
  }
  // A sign starts the amount of a debt transaction.
  return /^[\d+-]$/.test(press.key)
    ? { kind: 'edit', text: press.key }
    : edits.find(([key]) => matchesShortcut(press, key))?.[1]
}

function nextField(row: number, col: number, { cols }: Size): GridMove {
  const next = cols[row]![cols[row]!.indexOf(col) + 1]
  if (next !== undefined) {
    return { row, col: next }
  }
  const below = cols[row + 1]
  return below ? { row: row + 1, col: below[0]! } : { row, col }
}

function previousField(row: number, col: number, { cols }: Size): GridMove {
  const previous = cols[row]![cols[row]!.indexOf(col) - 1]
  if (previous !== undefined) {
    return { row, col: previous }
  }
  const above = cols[row - 1]
  return above ? { row: row - 1, col: above.at(-1)! } : { row, col }
}
