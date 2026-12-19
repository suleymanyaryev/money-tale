import { describe, expect, it } from 'vitest'
import { isTheme } from './theme'

describe('isTheme', () => {
  it.each(['system', 'light', 'dark'])('accepts %s', (value) => {
    expect(isTheme(value)).toBe(true)
  })

  it.each(['Dark', '', 'auto', undefined, null, 1, {}])('rejects %j', (value) => {
    expect(isTheme(value)).toBe(false)
  })
})
