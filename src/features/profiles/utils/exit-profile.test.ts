import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { setWaitForWrites } from '@/shared/profile/pending-writes'
import { setTabProfile, tabProfile } from '@/shared/profile/tab-profile'
import { setDropUnsavedWork } from '@/shared/profile/unsaved-work'
import { exitProfile, tellTabsToExit } from './exit-profile'
import { profileOfTab } from './open-profile'

const assign = vi.fn<(address: string) => void>()
const reload = vi.fn<() => void>()
const real = { id: 'real', file: 'real.db' }
const listed = [
  { ...real, name: 'Real' },
  { id: 'testing', name: 'Testing', file: 'testing.db' },
]

/** Another tab of the app, with what it has heard. */
let other: BroadcastChannel
let heard: unknown[]

beforeEach(() => {
  assign.mockReset()
  reload.mockReset()
  vi.stubGlobal('location', { assign, reload })
  setWaitForWrites(() => Promise.resolve())
  localStorage.setItem('profiles', JSON.stringify({ profiles: listed }))
  setTabProfile(real)
  heard = []
  other = new BroadcastChannel('money-tale-exit')
  other.addEventListener('message', ({ data }) => {
    heard.push(data)
  })
})
afterEach(() => {
  other.close()
  sessionStorage.clear()
  localStorage.clear()
  document.body.hidden = false
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

/** A message would have come by now. */
const aWhile = () => new Promise((resolve) => setTimeout(resolve, 20))

it('tells the other tabs which profile, and leaves it for the first address', async () => {
  exitProfile()

  await vi.waitFor(() => expect(assign).toHaveBeenCalledExactlyOnceWith('/'))
  expect(tabProfile()).toBeUndefined()
  await vi.waitFor(() => expect(heard).toEqual(['real']))
})

it('is blank and without its key at once, and leaves once the writes still waiting are done', async () => {
  const writes = Promise.withResolvers<void>()
  setWaitForWrites(() => writes.promise)

  exitProfile()
  expect(document.body.hidden).toBe(true)
  expect(tabProfile()).toBeUndefined()

  // A reload would drop them.
  await aWhile()
  expect(assign).not.toHaveBeenCalled()
  writes.resolve()
  await vi.waitFor(() => expect(assign).toHaveBeenCalledOnce())
})

it.each([
  ['this tab', exitProfile],
  ['another tab', () => other.postMessage('real')],
])('drops what the browser would ask about when %s exits, before it waits', async (_, exit) => {
  const drop = vi.fn<() => void>()
  const forget = setDropUnsavedWork(drop)
  setWaitForWrites(() => new Promise(() => {}))

  exit()

  await vi.waitFor(() => expect(drop).toHaveBeenCalledOnce())
  expect(assign).not.toHaveBeenCalled()
  forget()
})

it('leaves after a few seconds also when a write never ends', async () => {
  vi.useFakeTimers()
  setWaitForWrites(() => new Promise(() => {}))

  exitProfile()
  await vi.advanceTimersByTimeAsync(4000)
  expect(assign).not.toHaveBeenCalled()

  await vi.advanceTimersByTimeAsync(1000)
  expect(assign).toHaveBeenCalledExactlyOnceWith('/')
})

it('leaves when another tab exits its profile, and stays when it is another one', async () => {
  other.postMessage('testing')
  await aWhile()
  expect(assign).not.toHaveBeenCalled()
  expect(tabProfile()).toEqual(real)

  other.postMessage('real')
  await vi.waitFor(() => expect(assign).toHaveBeenCalledExactlyOnceWith('/'))
  expect(tabProfile()).toBeUndefined()
})

const putAway = () => dispatchEvent(new Event('pagehide'))
const bringBack = () => dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))

it('starts over when Back brings the page back after it has left', async () => {
  exitProfile()
  await vi.waitFor(() => expect(assign).toHaveBeenCalledOnce())
  // Nothing of the profile is on the page that the browser keeps.
  expect(document.body.hidden).toBe(true)

  putAway()
  bringBack()

  expect(reload).toHaveBeenCalled()
})

it.each([
  ['its profile was exited since', () => tellTabsToExit('real')],
  ['the tab has opened another profile since', () => setTabProfile(listed[1]!)],
])('starts over, blank, when Back brings back a page and %s', (_, meanwhile) => {
  const drop = vi.fn<() => void>(() => expect(reload).not.toHaveBeenCalled())
  const forget = setDropUnsavedWork(drop)
  putAway()
  meanwhile()

  bringBack()

  expect(document.body.hidden).toBe(true)
  expect(drop).toHaveBeenCalledOnce()
  expect(reload).toHaveBeenCalledOnce()
  forget()
})

it.each([
  ['its profile is still open', () => tellTabsToExit('testing')],
  [
    'it had none',
    () => {
      sessionStorage.clear()
      putAway()
    },
  ],
])('keeps what a page shows when Back brings it back and %s', (_, meanwhile) => {
  putAway()
  meanwhile()

  bringBack()

  expect(document.body.hidden).toBe(false)
  expect(reload).not.toHaveBeenCalled()
})

it('tells the tabs of any profile to leave it, from a tab with none open', async () => {
  sessionStorage.clear()

  tellTabsToExit('testing')

  await vi.waitFor(() => expect(heard).toEqual(['testing']))
  await aWhile()
  expect(assign).not.toHaveBeenCalled()
})

it('leaves nothing open in a tab that never heard of the exit', () => {
  // What a tab that the browser discarded wakes with: all that it kept, and no message.
  const kept = sessionStorage.getItem('profile')!
  expect(profileOfTab()?.id).toBe('real')

  tellTabsToExit('real')

  sessionStorage.setItem('profile', kept)
  expect(profileOfTab()).toBeUndefined()
})

it('keeps the profile open in a tab of one that was not exited', () => {
  tellTabsToExit('testing')

  expect(profileOfTab()?.id).toBe('real')
})
