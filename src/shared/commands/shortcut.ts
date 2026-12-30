type CharOf<Text extends string> = Text extends `${infer First}${infer Rest}`
  ? First | CharOf<Rest>
  : never
type Key =
  | CharOf<'abcdefghijklmnopqrstuvwxyz0123456789[]/\\?+-'>
  | 'enter'
  | 'escape'
  | 'tab'
  | 'backspace'
  | 'arrowup'
  | 'arrowdown'
  | 'arrowleft'
  | 'arrowright'

/** A key of a pane, pressed alone or with Shift. */
export type PaneKey = Key | `shift+${Key}`

/**
 * A key pressed after the prefix such as "prefix t" or "prefix shift+tab", one with Cmd (Ctrl on
 * Windows and Linux) such as "mod+k", or one with Alt such as "alt+arrowup". A key alone belongs
 * to a pane, never to a command.
 */
export type Shortcut = `prefix ${PaneKey}` | `mod+${Key}` | `alt+${Key}`

export function prefixKey(shortcut: Shortcut | PaneKey) {
  return shortcut.startsWith('prefix ') ? (shortcut.slice('prefix '.length) as PaneKey) : undefined
}

type KeyInput = Pick<KeyboardEvent, 'key' | 'code' | 'metaKey' | 'ctrlKey' | 'altKey'> &
  Partial<Pick<KeyboardEvent, 'shiftKey'>>

/** Letters and brackets are read by key position when the layout isn't Latin, so "t" also works in Russian. */
function pressedKey({ key, code, shiftKey }: KeyInput) {
  // French AZERTY types it on the key of M, and Dvorak on the key of the left bracket.
  if (key === '?') {
    return key
  }
  // Without Shift, the key of the plus types an equals sign, as on the browser's own zoom keys.
  if (key === '=') {
    return '+'
  }
  const bracket = { BracketLeft: '[', BracketRight: ']' }[code]
  if (bracket) {
    return bracket
  }
  // Shift with the key of the slash types a comma in the Russian layout.
  if (code === 'Slash' && shiftKey && !/^[a-z]$/i.test(key)) {
    return '?'
  }
  // The key of the slash types a full stop in the Russian layout.
  if (code === 'Slash' && key === '.') {
    return '/'
  }
  // The key of the backslash types ё there on a Mac.
  if (code === 'Backslash' && key.toLowerCase() === 'ё') {
    return '\\'
  }
  const letter = /^Key([A-Z])$/.exec(code)?.[1]
  return letter && !/^[a-z]$/i.test(key) ? letter.toLowerCase() : key.toLowerCase()
}

/** Shift is looked at only when the key names it, so a capital letter still matches. */
export function matchesShortcut(event: KeyInput, shortcut: Shortcut | PaneKey) {
  const modifier = /^(mod|alt|shift)\+/.exec(shortcut)?.[1]
  const key = modifier ? shortcut.slice(modifier.length + 1) : shortcut
  return (
    (event.metaKey || event.ctrlKey) === (modifier === 'mod') &&
    event.altKey === (modifier === 'alt') &&
    (modifier !== 'shift' || event.shiftKey === true) &&
    pressedKey(event) === key
  )
}

/** Ctrl+B on every platform: Cmd+B belongs to the browser and to text fields on a Mac. */
export function isPrefix(event: KeyInput) {
  return event.ctrlKey && !event.metaKey && !event.altKey && pressedKey(event) === 'b'
}

const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform)

/** Also labels the prefix on its own, as "prefix". */
export function shortcutLabel(key: Shortcut | PaneKey | 'prefix'): string {
  const mac = isMac()
  const prefix = mac ? '⌃B' : 'Ctrl+B'
  if (key === 'prefix') {
    return prefix
  }
  const second = prefixKey(key)
  if (second) {
    return `${prefix} ${shortcutLabel(second)}`
  }
  const modifier = /^(mod|alt|shift)\+/.exec(key)?.[1]
  const name = keyName(modifier ? key.slice(modifier.length + 1) : key)
  if (modifier === 'shift') {
    return `${mac ? '⇧' : 'Shift+'}${name}`
  }
  if (modifier === 'alt') {
    return `${mac ? '⌥' : 'Alt'} ${name}`
  }
  if (modifier === 'mod') {
    return `${mac ? '⌘' : 'Ctrl'} ${name}`
  }
  return name
}

function keyName(key: string) {
  const arrow = { arrowup: '↑', arrowdown: '↓' }[key]
  return arrow ?? (key.length === 1 ? key.toUpperCase() : key[0]!.toUpperCase() + key.slice(1))
}

/** True while keys belong to a text field, so most Alt shortcuts must not run. */
export function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  if (target instanceof HTMLInputElement) {
    return !/^(radio|checkbox|button)$/.test(target.type)
  }
  // A select of ours, the options of its popup, and a calendar.
  if (target.closest('[role="combobox"], [role="listbox"], [role="dialog"]')) {
    return true
  }
  return target.isContentEditable || /^(TEXTAREA|SELECT)$/.test(target.tagName)
}
