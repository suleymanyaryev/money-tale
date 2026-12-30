import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { setDropUnsavedWork } from '../profile/unsaved-work'
import { endWorkersOfKeptPages } from './end-workers-of-kept-pages'

const ended: string[] = []
let database: Worker
const reload = vi.fn<() => void>()

class FakeWorker {
  readonly script: string
  constructor(script: string) {
    this.script = script
  }
  terminate() {
    ended.push(this.script)
  }
}

beforeAll(() => {
  vi.stubGlobal('Worker', FakeWorker)
  vi.stubGlobal('location', { reload })
  endWorkersOfKeptPages()
  database = new Worker('database.js')
})
afterAll(() => {
  vi.unstubAllGlobals()
})
beforeEach(() => {
  ended.length = 0
  reload.mockReset()
})

const putAway = (persisted: boolean) =>
  dispatchEvent(Object.assign(new Event('pagehide'), { persisted }))
const show = (persisted: boolean) =>
  dispatchEvent(Object.assign(new Event('pageshow'), { persisted }))

it('ends the workers of a page that is left and kept, at once', () => {
  putAway(true)

  expect(database).toBeInstanceOf(FakeWorker)
  expect(ended).toEqual(['database.js'])
})

it('leaves the workers of a page that is not kept, as they go with it', () => {
  putAway(false)

  expect(ended).toEqual([])
})

it('starts a kept page over when it is brought back, as its workers are gone', () => {
  const drop = vi.fn<() => void>(() => expect(reload).not.toHaveBeenCalled())
  const forget = setDropUnsavedWork(drop)
  show(false)
  expect(reload).not.toHaveBeenCalled()

  show(true)

  expect(drop).toHaveBeenCalledOnce()
  expect(reload).toHaveBeenCalledOnce()
  forget()
})
