import { describe, expect, it } from 'vitest'
import { whyNotDelete } from './wallet-uses'

const why = (hasTransactions: number, inHeader: number) =>
  whyNotDelete({ hasTransactions, inHeader })

describe('why a wallet cannot be deleted', () => {
  it('names its transactions first, then the header of a receipt', () => {
    expect(why(1, 1)).toBe('Cannot be deleted while it has transactions. Archive it instead.')
    expect(why(0, 1)).toBe('Cannot be deleted while it is in the header of a receipt.')
  })

  it('gives no reason for a wallet that nothing uses', () => {
    expect(why(0, 0)).toBeUndefined()
  })
})
