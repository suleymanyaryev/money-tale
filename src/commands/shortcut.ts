/** A single key such as "t" or "/", or one with Cmd (Ctrl on Windows and Linux) such as "mod+k". */
export type Shortcut = string

type KeyInput = Pick<KeyboardEvent, 'key' | 'code' | 'metaKey' | 'ctrlKey' | 'altKey'>

/** Letters are read by key position when the layout isn't Latin, so "t" also works in Russian. */
function pressedKey({ key, code }: KeyInput) {
  const letter = /^Key([A-Z])$/.exec(code)?.[1]
  return letter && !/^[a-z]$/i.test(key) ? letter.toLowerCase() : key.toLowerCase()
}

export function matchesShortcut(event: KeyInput, shortcut: Shortcut) {
  const needsMod = shortcut.startsWith('mod+')
  const key = needsMod ? shortcut.slice(4) : shortcut
  return (event.metaKey || event.ctrlKey) === needsMod && !event.altKey && pressedKey(event) === key
}

const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform)

export function shortcutLabel(shortcut: Shortcut) {
  const key = shortcut.replace('mod+', '')
  const name = key.length === 1 ? key.toUpperCase() : key[0]!.toUpperCase() + key.slice(1)
  const mod = isMac() ? '⌘' : 'Ctrl'
  return shortcut.startsWith('mod+') ? `${mod} ${name}` : name
}

/** True while keys belong to a text field, so single-key shortcuts must not run. */
export function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  if (target instanceof HTMLInputElement) return !/^(radio|checkbox|button)$/.test(target.type)
  return target.isContentEditable || /^(TEXTAREA|SELECT)$/.test(target.tagName)
}
