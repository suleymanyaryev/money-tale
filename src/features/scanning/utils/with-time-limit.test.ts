import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { withTimeLimit } from './with-time-limit'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

it('ends the work once the time has passed', async () => {
  let ended = false
  const work = withTimeLimit(
    1000,
    (signal) =>
      new Promise((resolve) => {
        signal.addEventListener('abort', () => {
          ended = true
          resolve('no answer')
        })
      }),
  )
  vi.advanceTimersByTime(999)
  expect(ended).toBe(false)
  vi.advanceTimersByTime(1)
  expect(await work).toBe('no answer')
})

it('leaves no timer behind work that ends in time', async () => {
  expect(await withTimeLimit(1000, () => Promise.resolve('done'))).toBe('done')
  expect(vi.getTimerCount()).toBe(0)
})
