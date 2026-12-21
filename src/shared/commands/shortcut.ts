/**
 * A single key such as "t" or "/", or one with Cmd (Ctrl on Windows and Linux) such as "mod+k",
 * or with Alt such as "alt+arrowup".
 */
export type Shortcut = string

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

export function matchesShortcut(event: KeyInput, shortcut: Shortcut) {
  const needsMod = shortcut.startsWith('mod+')
  const needsAlt = shortcut.startsWith('alt+')
  const key = needsMod || needsAlt ? shortcut.slice(4) : shortcut
  return (
    (event.metaKey || event.ctrlKey) === needsMod &&
    event.altKey === needsAlt &&
    pressedKey(event) === key
  )
}

const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform)

export function shortcutLabel(shortcut: Shortcut) {
  const key = shortcut.replace(/^(mod|alt)\+/, '')
  const arrow = { arrowup: '↑', arrowdown: '↓' }[key]
  const capital = key.length === 1 ? key.toUpperCase() : key[0]!.toUpperCase() + key.slice(1)
  const name = arrow ?? capital
  const mac = isMac()
  if (shortcut.startsWith('alt+')) {
    return `${mac ? '⌥' : 'Alt'} ${name}`
  }
  if (shortcut.startsWith('mod+')) {
    return `${mac ? '⌘' : 'Ctrl'} ${name}`
  }
  return name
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
