import { afterEach, describe, expect, it, vi } from 'vitest'
import { IntegrityError, NameTakenError } from '@/shared/errors/integrity-error'
import { saveForm } from './save-form'

afterEach(() => {
  vi.restoreAllMocks()
})

const failure = 'The wallet could not be saved.'

describe('saveForm', () => {
  it('says the save went through, and sets no error', async () => {
    const setError = vi.fn()

    expect(await saveForm(() => Promise.resolve(), failure, setError)).toBe(true)
    expect(setError).not.toHaveBeenCalled()
  })

  it('puts a taken name on the name field, in the words of the error', async () => {
    const setError = vi.fn()
    const taken = new NameTakenError('Another wallet already has this name.')

    expect(await saveForm(() => Promise.reject(taken), failure, setError)).toBe(false)
    expect(setError.mock.calls).toEqual([
      ['name', { message: 'Another wallet already has this name.' }],
    ])
  })

  it('puts any other refusal on the form', async () => {
    const setError = vi.fn()
    const refused = new IntegrityError('An archived wallet cannot be changed.')

    expect(await saveForm(() => Promise.reject(refused), failure, setError)).toBe(false)
    expect(setError.mock.calls).toEqual([
      ['root', { message: 'An archived wallet cannot be changed.' }],
    ])
  })

  it('logs a failure with no reason, and asks on the form to try again', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const setError = vi.fn()
    const broken = new Error('disk full')

    expect(await saveForm(() => Promise.reject(broken), failure, setError)).toBe(false)
    expect(setError.mock.calls).toEqual([
      ['root', { message: 'The wallet could not be saved. Try again.' }],
    ])
    expect(log).toHaveBeenCalledWith(failure, broken)
  })
})
