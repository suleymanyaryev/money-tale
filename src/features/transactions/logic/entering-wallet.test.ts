import { describe, expect, it } from 'vitest'
import { enteringWalletId } from './entering-wallet'

const active = [{ id: 'cash' }, { id: 'card' }]

describe('enteringWalletId', () => {
  it('is the remembered wallet', () => {
    expect(enteringWalletId(active, 'card')).toBe('card')
  })

  it('is the first active wallet before any choice, and when the remembered one is archived or gone', () => {
    expect(enteringWalletId(active, undefined)).toBe('cash')
    expect(enteringWalletId(active, 'archived')).toBe('cash')
  })

  it('is none without an active wallet', () => {
    expect(enteringWalletId([], 'cash')).toBeUndefined()
  })
})
