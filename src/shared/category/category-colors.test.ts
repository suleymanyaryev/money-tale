import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { categoryColors } from './category-colors'

const tokens = readFileSync('docs/branding/tokens.css', 'utf8')

const rgb = (hex: string) =>
  [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255)

function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

const contrast = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].toSorted((x, y) => y - x)
  return (light! + 0.05) / (dark! + 0.05)
}

/** The tokens of one theme: the block that starts with `selector`, up to its closing brace. */
function theme(selector: string): Record<string, string> {
  const start = tokens.indexOf(`${selector} {`)
  const block = tokens.slice(start, tokens.indexOf('\n}', start))
  const values: Record<string, string> = {}
  for (const [, name, value] of block.matchAll(/(--color-[\w-]+):\s*(#[0-9A-Fa-f]{6})/g)) {
    values[name!] = value!
  }
  return values
}

describe.each([
  ['light', ':root'],
  ['dark', '[data-theme="dark"]'],
])('the category colours in the %s theme', (_name, selector) => {
  const values = theme(selector)

  it('has the eleven colours', () => {
    expect(categoryColors).toHaveLength(11)
  })

  it.each(categoryColors)('%s keeps an icon readable, with a contrast of at least 3:1', (color) => {
    expect(values[`--color-cat-${color}`], color).toBeDefined()
    expect(
      contrast(values[`--color-cat-${color}`]!, values['--color-cat-on']!),
    ).toBeGreaterThanOrEqual(3)
  })
})
