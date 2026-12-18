import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { applyTheme, isTheme } from './theme'

const metaColors = () =>
  [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].map(
    (meta) => meta.content,
  )

// happy-dom lacks `media` on meta elements, which every real browser has.
beforeAll(() => {
  Object.defineProperty(HTMLMetaElement.prototype, 'media', {
    configurable: true,
    get(this: HTMLMetaElement) {
      return this.getAttribute('media') ?? ''
    },
  })
})
beforeEach(() => {
  document.head.innerHTML = `
    <meta name="theme-color" content="#FFFBF2" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#1C1A1E" media="(prefers-color-scheme: dark)" />
    <meta name="description" content="not a bar colour" />`
  delete document.documentElement.dataset.theme
  localStorage.clear()
})
afterEach(() => vi.unstubAllGlobals())

describe('isTheme', () => {
  it.each(['system', 'light', 'dark'])('accepts %s', (value) => {
    expect(isTheme(value)).toBe(true)
  })

  it.each(['Dark', '', 'auto', undefined, null, 1, {}])('rejects %j', (value) => {
    expect(isTheme(value)).toBe(false)
  })
})

describe('applyTheme', () => {
  it('marks the page with a chosen theme', () => {
    applyTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    applyTheme('light')
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('removes the mark when following the system', () => {
    applyTheme('dark')
    applyTheme('system')
    expect(document.documentElement.dataset.theme).toBeUndefined()
  })

  it('paints the browser bar in the chosen theme, whatever the system prefers', () => {
    applyTheme('dark')
    expect(metaColors()).toEqual(['#1C1A1E', '#1C1A1E'])
    applyTheme('light')
    expect(metaColors()).toEqual(['#FFFBF2', '#FFFBF2'])
  })

  it('gives each bar colour back to its own scheme when following the system', () => {
    applyTheme('dark')
    applyTheme('system')
    expect(metaColors()).toEqual(['#FFFBF2', '#1C1A1E'])
  })

  it('leaves other meta tags alone', () => {
    applyTheme('dark')
    expect(document.querySelector('meta[name="description"]')).toHaveProperty(
      'content',
      'not a bar colour',
    )
  })

  it('remembers the theme for the next first paint', () => {
    applyTheme('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
    applyTheme('system')
    expect(localStorage.getItem('theme')).toBe('system')
  })

  it('still shows the theme when the browser blocks local storage', () => {
    vi.stubGlobal('localStorage', {
      setItem: () => {
        throw new DOMException('Blocked', 'SecurityError')
      },
    })
    expect(() => applyTheme('dark')).not.toThrow()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(metaColors()).toEqual(['#1C1A1E', '#1C1A1E'])
  })
})
