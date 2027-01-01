import { afterEach, expect, it, vi } from 'vitest'
import { createdOrRefused } from './created-or-refused'
import { NameTakenError } from './integrity-error'

afterEach(() => {
  vi.restoreAllMocks()
})

it('returns the row that was made', async () => {
  const bottle = { id: 'u1', name: 'bottle' }
  expect(await createdOrRefused(() => Promise.resolve(bottle), 'Not made.')).toBe(bottle)
})

it('returns the reason when the row is refused', async () => {
  const taken = new NameTakenError('Another unit already has this name.')
  expect(await createdOrRefused(() => Promise.reject(taken), 'Not made.')).toEqual({
    refusal: 'Another unit already has this name.',
  })
})

it('returns the fallback text after any other failure', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  expect(await createdOrRefused(() => Promise.reject(new Error('disk')), 'Not made.')).toEqual({
    refusal: 'Not made.',
  })
})
