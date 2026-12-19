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

  it('is not case sensitive, so Shift or Caps Lock do not hide a shortcut', () => {
    expect(matchesShortcut(press('T', 'KeyT'), 't')).toBe(true)
  })

  it('matches punctuation by the character typed', () => {
    expect(matchesShortcut(press('/', 'Slash'), '/')).toBe(true)
    expect(matchesShortcut(press('?', 'Slash'), '/')).toBe(false)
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

  it('writes Ctrl elsewhere', () => {
    vi.stubGlobal('navigator', { platform: 'Win32' })
    expect(shortcutLabel('mod+k')).toBe('Ctrl K')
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
