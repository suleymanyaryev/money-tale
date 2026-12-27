import { emit } from '@tauri-apps/api/event'
import { clearMocks, mockIPC, mockWindows } from '@tauri-apps/api/mocks'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { beforeWindowCloses, listenForWindowClose } from './before-window-closes'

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

async function close() {
  await emit('tauri://close-requested')
  await settle()
}

it('lets the window go from a page with no work to do first', async () => {
  listenForWindowClose()
  await settle()

  await close()

  expect(destroyed).toBe(1)
})

it('lets the window go only once the work is done', async () => {
  const work = Promise.withResolvers<void>()
  listenForWindowClose()
  const stop = beforeWindowCloses(() => work.promise)
  await settle()

  await close()
  expect(destroyed).toBe(0)

  work.resolve()
  await settle()
  expect(destroyed).toBe(1)
  stop()
})

it('does the work no more once it is stopped, and still lets the window go', async () => {
  const work = vi.fn(() => Promise.resolve())
  listenForWindowClose()
  beforeWindowCloses(work)()
  await settle()

  await close()

  expect(work).not.toHaveBeenCalled()
  expect(destroyed).toBe(1)
})
