import { expect, it } from 'vitest'
import { isHeic } from './is-heic'

const ascii = (text: string) => new TextEncoder().encode(text)

/** The first bytes of a file whose `ftyp` box has these brands, the main one first. */
function start([main, ...compatible]: string[], box = 'ftyp') {
  return Uint8Array.of(
    0,
    0,
    0,
    16 + compatible.length * 4,
    ...ascii(box + main),
    0,
    0,
    0,
    0,
    // The next box follows, whose words are no brands.
    ...ascii(`${compatible.join('')}heicmeta`),
  )
}

it.each([
  ['the one macOS writes', ['heic', 'mif1', 'MiPr', 'miaf', 'MiHB', 'heic']],
  ['ten bits', ['heix', 'mif1']],
  ['a sequence', ['hevc', 'msf1']],
  ['a general main brand, with HEIC among the others', ['mif1', 'miaf', 'heic']],
])('knows a HEIC: %s', (_, brands) => {
  expect(isHeic(start(brands))).toBe(true)
})

it.each([
  ['an AVIF', ['avif', 'mif1', 'miaf']],
  ['an AVIF with a general main brand', ['mif1', 'avif', 'miaf']],
  ['a general brand alone', ['mif1']],
  ['a film', ['isom', 'iso2', 'mp41']],
])('takes nothing else for a HEIC: %s', (_, brands) => {
  expect(isHeic(start(brands))).toBe(false)
})

it('takes no other file for a HEIC', () => {
  expect(isHeic(new Uint8Array())).toBe(false)
  expect(isHeic(Uint8Array.of(0xff, 0xd8, 0xff, 0xe0))).toBe(false)
  expect(isHeic(start(['heic'], 'free'))).toBe(false)
})
