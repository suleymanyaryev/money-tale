import { matchesShortcut, type PaneKey } from '@/shared/commands/shortcut'
import { isMark, isShownOnly, type DetailField } from './details'
import type { KeyPress } from './key-press'
import type { TransferField } from './transfer-details'

interface Place {
  at: number
  count: number
  field: DetailField | TransferField
}

export type DetailsAction =
  { kind: 'select'; at: number } | { kind: 'edit' } | { kind: 'switch' } | { kind: 'list' }

export function detailsKey(
  press: KeyPress,
  { at, count, field }: Place,
): DetailsAction | undefined {
  if (press.metaKey || press.ctrlKey || press.altKey) {
    return undefined
  }
  const is = (...keys: PaneKey[]) => keys.some((key) => matchesShortcut(press, key))
  if (is('arrowdown', 'j')) {
    return { kind: 'select', at: Math.min(count - 1, at + 1) }
  }
  if (is('arrowup', 'k')) {
    return { kind: 'select', at: Math.max(0, at - 1) }
  }
  if (is('enter')) {
    if (field === 'exchange rate' || isShownOnly(field)) {
      return undefined
    }
    return { kind: isMark(field) ? 'switch' : 'edit' }
  }
  return is('h') ? { kind: 'list' } : undefined
}

export function detailsEditKey(
  press: KeyPress,
  { at, count }: Omit<Place, 'field'>,
): { kind: 'keep'; to: number } | { kind: 'cancel' } | undefined {
  if (matchesShortcut(press, 'escape')) {
    return { kind: 'cancel' }
  }
  if (matchesShortcut(press, 'enter')) {
    return { kind: 'keep', to: at }
  }
  if (matchesShortcut(press, 'tab')) {
    return { kind: 'keep', to: press.shiftKey ? Math.max(0, at - 1) : Math.min(count - 1, at + 1) }
  }
  return undefined
}
