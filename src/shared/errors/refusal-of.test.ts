import { afterEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError } from './integrity-error'
import { refusalOf } from './refusal-of'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('refusalOf', () => {
  it('returns nothing when the write goes through', async () => {
    expect(await refusalOf(() => Promise.resolve(), 'could not save the line')).toBeUndefined()
  })

  it('returns the text of a refusal', async () => {
    const refused = new IntegrityError('No USD rate on 18 Dec')

    expect(await refusalOf(() => Promise.reject(refused), 'could not save the line')).toBe(
      'No USD rate on 18 Dec',
    )
  })

  it('logs any other failure and returns the fallback text', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const failure = new Error('disk full')

    expect(await refusalOf(() => Promise.reject(failure), 'could not save the line')).toBe(
      'could not save the line',
    )
    expect(log).toHaveBeenCalledWith('could not save the line', failure)
  })
})
