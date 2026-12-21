import { matchesShortcut } from '@/shared/commands/shortcut'

type KeyPress = Pick<KeyboardEvent, 'key' | 'code' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>

interface Place {
  at: number
  count: number
  field: string
}

export type DetailsAction =
  | { kind: 'select'; at: number }
  | { kind: 'edit' }
  | { kind: 'switch' }
  /** To the add pane. */
  | { kind: 'add' }
  | { kind: 'list' }
  | { kind: 'delete' }
  | { kind: 'undo' }
  /** The key is the pane's, and does nothing. */
  | { kind: 'ignore' }

/** What a key does in the details pane, or undefined when it is not the pane's. */
export function detailsKey(
  press: KeyPress,
  { at, count, field }: Place,
): DetailsAction | undefined {
  if (press.metaKey || press.ctrlKey || press.altKey) {
    return undefined
  }
  const is = (...keys: string[]) => keys.some((key) => matchesShortcut(press, key))
  if (is('arrowdown', 'j')) {
    return { kind: 'select', at: Math.min(count - 1, at + 1) }
  }
  if (is('arrowup', 'k')) {
    return { kind: 'select', at: Math.max(0, at - 1) }
  }
  if (is('enter')) {
    return { kind: field === 'finish' ? 'switch' : 'edit' }
  }
  if (is('escape', 'n')) {
    return { kind: 'add' }
  }
  if (is('h', 'arrowleft')) {
    return { kind: 'list' }
  }
  if (is('d')) {
    return { kind: 'delete' }
  }
  if (is('u')) {
    return { kind: 'undo' }
  }
  // A letter must not reach the app's section shortcuts, so it is taken and does nothing.
  return /^\p{L}$/u.test(press.key) ? { kind: 'ignore' } : undefined
}

/** What Enter, Tab or Escape does at the end of an edit. */
export function detailsEditKey(
  press: KeyPress,
  { at, count }: Place,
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
