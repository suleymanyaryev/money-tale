/**
 * A key pressed after the prefix such as "prefix t", one with Cmd (Ctrl on Windows and Linux) such
 * as "mod+k", or one with Alt such as "alt+arrowup". A key alone belongs to a pane, never to a
 * command.
 */
export type Shortcut = `prefix ${string}` | `mod+${string}` | `alt+${string}`

type KeyInput = Pick<KeyboardEvent, 'key' | 'code' | 'metaKey' | 'ctrlKey' | 'altKey'>

/** Letters and brackets are read by key position when the layout isn't Latin, so "t" also works in Russian. */
function pressedKey({ key, code }: KeyInput) {
  const bracket = { BracketLeft: '[', BracketRight: ']' }[code]
  if (bracket) {
    return bracket
  }
  const letter = /^Key([A-Z])$/.exec(code)?.[1]
  return letter && !/^[a-z]$/i.test(key) ? letter.toLowerCase() : key.toLowerCase()
}

/** Matches a key of a pane such as "j", or a shortcut with Cmd or Alt. */
export function matchesShortcut(event: KeyInput, shortcut: string) {
  const needsMod = shortcut.startsWith('mod+')
  const needsAlt = shortcut.startsWith('alt+')
  const key = needsMod || needsAlt ? shortcut.slice(4) : shortcut
  return (
    (event.metaKey || event.ctrlKey) === needsMod &&
    event.altKey === needsAlt &&
    pressedKey(event) === key
  )
}

/** Ctrl+B on every platform: Cmd+B belongs to the browser and to text fields on a Mac. */
export function isPrefix(event: KeyInput) {
  return event.ctrlKey && !event.metaKey && !event.altKey && pressedKey(event) === 'b'
}

const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform)

/** Labels a shortcut, the prefix on its own ("prefix"), or a plain key of a pane such as "j". */
export function shortcutLabel(key: string) {
  const mac = isMac()
  const prefix = mac ? '⌃B' : 'Ctrl+B'
  if (key === 'prefix') {
    return prefix
  }
  const name = keyName(key.replace(/^(prefix |mod\+|alt\+)/, ''))
  if (key.startsWith('prefix ')) {
    return `${prefix} ${name}`
  }
  if (key.startsWith('alt+')) {
    return `${mac ? '⌥' : 'Alt'} ${name}`
  }
  if (key.startsWith('mod+')) {
    return `${mac ? '⌘' : 'Ctrl'} ${name}`
  }
  return name
}

function keyName(key: string) {
  const arrow = { arrowup: '↑', arrowdown: '↓' }[key]
  return arrow ?? (key.length === 1 ? key.toUpperCase() : key[0]!.toUpperCase() + key.slice(1))
}

/** True while keys belong to a text field, so single-key shortcuts must not run. */
export function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  if (target instanceof HTMLInputElement) {
    return !/^(radio|checkbox|button)$/.test(target.type)
  }
  return target.isContentEditable || /^(TEXTAREA|SELECT)$/.test(target.tagName)
}
