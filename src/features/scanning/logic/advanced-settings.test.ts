import { describe, expect, it } from 'vitest'
import { headersText, isAdvancedSet, readCap, readHeaders } from './advanced-settings'

describe('the cap', () => {
  it.each([
    ['8000', 8000],
    [' 1 ', 1],
    // The default is saved as no cap of its own.
    ['16000', null],
  ])('"%s" is read', (text, value) => {
    expect(readCap(text)).toEqual({ ok: true, value })
  })

  it.each(['', '0', '-5', '1.5', '16,000', '1e3', 'many', '9'.repeat(400)])(
    '"%s" is refused',
    (text) => {
      expect(readCap(text)).toEqual({
        ok: false,
        reason: 'Type a whole number above zero, in digits only.',
      })
    },
  )
})

describe('the extra headers', () => {
  it('are read one per line, without empty lines and the spaces around', () => {
    expect(readHeaders('X-Session: a b\n\n  x-url:https://a.example:80 \n')).toEqual({
      ok: true,
      value: { 'X-Session': 'a b', 'x-url': 'https://a.example:80' },
    })
    expect(readHeaders(' \n')).toEqual({ ok: true, value: {} })
  })

  // The browser throws for the last three, which would read as an endpoint that did not answer.
  it.each(['x-session', 'x-session:', ': a', 'x session: a', 'имя: a', 'x-name: имя'])(
    'are refused for the line "%s", by its number',
    (line) => {
      expect(readHeaders(`x-a: 1\n\n${line}\nx-b: 2`)).toEqual({
        ok: false,
        reason: 'Line 3 is not “name: value” in plain Latin characters, with no space in the name.',
      })
    },
  )

  it('are written back as they are read', () => {
    const text = 'X-Session: a\nx-url: https://a.example:80'
    const read = readHeaders(text)
    expect(read.ok && headersText(read.value)).toBe(text)
  })
})

it.each([
  [null, {}, false],
  [8000, {}, true],
  [null, { 'x-a': '1' }, true],
])(
  'a cap of %s with the headers %o differs from the defaults: %s',
  (maxTokens, extraHeaders, set) => {
    expect(isAdvancedSet({ maxTokens, extraHeaders })).toBe(set)
  },
)
