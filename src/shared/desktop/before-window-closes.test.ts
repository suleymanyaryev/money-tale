import { emit } from '@tauri-apps/api/event'
import { clearMocks, mockIPC, mockWindows } from '@tauri-apps/api/mocks'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { beforeWindowCloses } from './before-window-closes'

let destroyed: number

beforeEach(() => {
  destroyed = 0
  mockWindows('main')
  mockIPC(
    (command) => {
      if (command === 'plugin:window|destroy') {
        destroyed++
      }
    },
    { shouldMockEvents: true },
  )
})
afterEach(clearMocks)

const settle = () => new Promise((resolve) => setTimeout(resolve, 5))

it('lets the window go only once the work is done', async () => {
  const work = Promise.withResolvers<void>()
  beforeWindowCloses(() => work.promise)
  await settle()

  await emit('tauri://close-requested')
  await settle()
  expect(destroyed).toBe(0)

  work.resolve()
  await settle()
  expect(destroyed).toBe(1)
})

it('does nothing once it is stopped, also when that is at once', async () => {
  const work = vi.fn(() => Promise.resolve())
  const stop = beforeWindowCloses(work)
  stop()
  await settle()

  await emit('tauri://close-requested')
  await settle()

  expect(work).not.toHaveBeenCalled()
})
