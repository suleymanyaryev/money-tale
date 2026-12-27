import { describe, expect, it } from 'vitest'
import { confirmsDelete } from './delete-confirmation'

describe('confirmsDelete', () => {
  it('takes the name of the profile, exactly', () => {
    expect(confirmsDelete('Real money', 'Real money')).toBe(true)
  })

  it.each(['', 'Real', 'Real mone', 'real money', 'REAL MONEY', 'Real money ', ' Real money'])(
    'does not take "%s" for "Real money"',
    (typed) => {
      expect(confirmsDelete(typed, 'Real money')).toBe(false)
    },
  )
})
