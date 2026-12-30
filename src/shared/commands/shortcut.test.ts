import { afterEach, describe, expect, it, vi } from 'vitest'
import { isTyping, matchesShortcut, shortcutLabel } from './shortcut'

const press = (key: string, code: string, extra: Partial<KeyboardEvent> = {}) => ({
  key,
  code,
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  ...extra,
})

const make = (html: string) => {
  const host = document.createElement('div')
  host.innerHTML = html
  return host.firstElementChild
}

afterEach(() => vi.unstubAllGlobals())

describe('matchesShortcut', () => {
  it('reads a bracket by key position, as Option changes the character on a Mac', () => {
    expect(matchesShortcut(press('“', 'BracketLeft', { altKey: true }), 'alt+[')).toBe(true)
    expect(matchesShortcut(press('‘', 'BracketRight', { altKey: true }), 'alt+]')).toBe(true)
    expect(matchesShortcut(press('[', 'BracketLeft', { altKey: true }), 'alt+]')).toBe(false)
  })

  it('reads the plus also without Shift, where its key types an equals sign', () => {
    expect(matchesShortcut(press('=', 'Equal'), '+')).toBe(true)
    expect(matchesShortcut(press('+', 'Equal', { shiftKey: true }), '+')).toBe(true)
    expect(matchesShortcut(press('-', 'Minus'), '-')).toBe(true)
    expect(shortcutLabel('prefix +')).toMatch(/ \+$/)
  })

  it('accepts either Cmd or Ctrl for mod shortcuts', () => {
    expect(matchesShortcut(press('k', 'KeyK', { metaKey: true }), 'mod+k')).toBe(true)
    expect(matchesShortcut(press('k', 'KeyK', { ctrlKey: true }), 'mod+k')).toBe(true)
  })

  it('does not run a mod shortcut without the modifier, or a plain one with it', () => {
    expect(matchesShortcut(press('k', 'KeyK'), 'mod+k')).toBe(false)
    expect(matchesShortcut(press('k', 'KeyK', { ctrlKey: true }), 'k')).toBe(false)
  })

  it('ignores presses with Alt, which type other characters on some layouts', () => {
    expect(matchesShortcut(press('t', 'KeyT', { altKey: true }), 't')).toBe(false)
    expect(matchesShortcut(press('k', 'KeyK', { metaKey: true, altKey: true }), 'mod+k')).toBe(
      false,
    )
  })

  it('matches Alt with a named key, and nothing else', () => {
    expect(matchesShortcut(press('ArrowUp', 'ArrowUp', { altKey: true }), 'alt+arrowup')).toBe(true)
    expect(matchesShortcut(press('ArrowUp', 'ArrowUp'), 'alt+arrowup')).toBe(false)
    expect(matchesShortcut(press('ArrowDown', 'ArrowDown', { altKey: true }), 'alt+arrowup')).toBe(
      false,
    )
    expect(
      matchesShortcut(press('ArrowUp', 'ArrowUp', { altKey: true, ctrlKey: true }), 'alt+arrowup'),
    ).toBe(false)
    expect(matchesShortcut(press('ArrowUp', 'ArrowUp', { altKey: true }), 'arrowup')).toBe(false)
  })

  it('is not case sensitive, so Shift or Caps Lock do not hide a shortcut', () => {
    expect(matchesShortcut(press('T', 'KeyT'), 't')).toBe(true)
  })

  it('matches punctuation by the character typed', () => {
    expect(matchesShortcut(press('/', 'Slash'), '/')).toBe(true)
    expect(matchesShortcut(press('?', 'Slash'), '/')).toBe(false)
  })

  it('reads the slash by key position in the Russian layout, which types a full stop there', () => {
    expect(matchesShortcut(press('.', 'Slash'), '/')).toBe(true)
    expect(matchesShortcut(press(',', 'Slash', { shiftKey: true }), '/')).toBe(false)
    expect(matchesShortcut(press('.', 'Period'), '/')).toBe(false)
    expect(matchesShortcut(press('/', 'Digit7', { shiftKey: true }), '/')).toBe(true)
  })

  it('reads the backslash by key position in the Russian layout, which types ё there', () => {
    expect(matchesShortcut(press('\\', 'Backslash'), '\\')).toBe(true)
    expect(matchesShortcut(press('ё', 'Backslash'), '\\')).toBe(true)
    expect(matchesShortcut(press('ё', 'Backquote'), '\\')).toBe(false)
    expect(matchesShortcut(press('#', 'Backslash'), '\\')).toBe(false)
    expect(matchesShortcut(press('|', 'Backslash', { shiftKey: true }), '\\')).toBe(false)
  })

  it('matches a typed question mark on any layout, and Shift with the slash key in Russian', () => {
    expect(matchesShortcut(press('?', 'Slash', { shiftKey: true }), '?')).toBe(true)
    expect(matchesShortcut(press('?', 'Digit7', { shiftKey: true }), '?')).toBe(true)
    expect(matchesShortcut(press(',', 'Slash', { shiftKey: true }), '?')).toBe(true)
    expect(matchesShortcut(press('/', 'Slash'), '?')).toBe(false)
    expect(matchesShortcut(press('.', 'Slash'), '?')).toBe(false)
    // French AZERTY types it on the key of M, and Dvorak on the key of the left bracket.
    expect(matchesShortcut(press('?', 'KeyM', { shiftKey: true }), '?')).toBe(true)
    expect(matchesShortcut(press('?', 'BracketLeft', { shiftKey: true }), '?')).toBe(true)
    // Dvorak has z on the slash key.
    expect(matchesShortcut(press('Z', 'Slash', { shiftKey: true }), '?')).toBe(false)
  })

  it('does not confuse a Latin letter on another key with a Russian layout press', () => {
    // A Dvorak or AZERTY user typing "a" must get "a", not the letter printed on the physical key.
    expect(matchesShortcut(press('a', 'KeyQ'), 'q')).toBe(false)
    expect(matchesShortcut(press('a', 'KeyQ'), 'a')).toBe(true)
  })
})

describe('shortcutLabel', () => {
  it('shows a plain key as a capital', () => {
    expect(shortcutLabel('t')).toBe('T')
    expect(shortcutLabel('/')).toBe('/')
  })

  it('capitalises named keys', () => {
    expect(shortcutLabel('escape')).toBe('Escape')
  })

  it('writes the Cmd key on Apple devices', () => {
    vi.stubGlobal('navigator', { platform: 'MacIntel' })
    expect(shortcutLabel('mod+k')).toBe('⌘ K')
  })

  it('writes Alt with an arrow, as Option on Apple devices', () => {
    vi.stubGlobal('navigator', { platform: 'MacIntel' })
    expect(shortcutLabel('alt+arrowup')).toBe('⌥ ↑')
    vi.stubGlobal('navigator', { platform: 'Win32' })
    expect(shortcutLabel('alt+arrowdown')).toBe('Alt ↓')
  })

  it('writes Ctrl elsewhere', () => {
    vi.stubGlobal('navigator', { platform: 'Win32' })
    expect(shortcutLabel('mod+k')).toBe('Ctrl K')
  })

  it('writes a prefix key as the prefix and the key, the prefix being Ctrl on every platform', () => {
    vi.stubGlobal('navigator', { platform: 'MacIntel' })
    expect(shortcutLabel('prefix t')).toBe('⌃B T')
    expect(shortcutLabel('prefix')).toBe('⌃B')
    expect(shortcutLabel('prefix tab')).toBe('⌃B Tab')
    expect(shortcutLabel('prefix shift+tab')).toBe('⌃B ⇧Tab')
    vi.stubGlobal('navigator', { platform: 'Win32' })
    expect(shortcutLabel('prefix n')).toBe('Ctrl+B N')
    expect(shortcutLabel('prefix shift+tab')).toBe('Ctrl+B Shift+Tab')
    expect(shortcutLabel('prefix')).toBe('Ctrl+B')
  })

  it('treats iPhone and iPad as Apple devices', () => {
    vi.stubGlobal('navigator', { platform: 'iPad' })
    expect(shortcutLabel('mod+k')).toBe('⌘ K')
  })
})

describe('isTyping', () => {
  it.each([
    '<input />',
    '<input type="text" />',
    '<input type="search" />',
    '<input type="number" />',
    '<textarea></textarea>',
    '<select></select>',
    '<div contenteditable="true"></div>',
    '<button role="combobox"></button>',
    '<ul role="listbox"></ul>',
    '<div role="dialog" aria-label="Calendar"></div>',
  ])('is true for %s', (html) => {
    expect(isTyping(make(html))).toBe(true)
  })

  it.each([
    '<input type="checkbox" />',
    '<input type="radio" />',
    '<input type="button" />',
    '<button></button>',
    '<div></div>',
  ])('is false for %s', (html) => {
    expect(isTyping(make(html))).toBe(false)
  })

  it('is false when the key press has no element, such as one aimed at the window', () => {
    expect(isTyping(null)).toBe(false)
    expect(isTyping(globalThis)).toBe(false)
    expect(isTyping(document)).toBe(false)
  })
})
