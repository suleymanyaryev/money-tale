import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { setWaitForWrites } from '@/shared/profile/pending-writes'
import { setTabProfile, tabProfile } from '@/shared/profile/tab-profile'
import { exitProfile, tellTabsToExit } from './exit-profile'
import { profileOfTab } from './open-profile'

const assign = vi.fn<(address: string) => void>()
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
  vi.stubGlobal('location', { assign })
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
})

/** A message would have come by now. */
const aWhile = () => new Promise((resolve) => setTimeout(resolve, 20))

it('tells the other tabs which profile, and leaves it for the first address', async () => {
  exitProfile()

  await vi.waitFor(() => expect(assign).toHaveBeenCalledExactlyOnceWith('/'))
  expect(tabProfile()).toBeUndefined()
  await vi.waitFor(() => expect(heard).toEqual(['real']))
})

it('leaves only once the writes still waiting are done, as a reload would drop them', async () => {
  const writes = Promise.withResolvers<void>()
  setWaitForWrites(() => writes.promise)

  exitProfile()
  await aWhile()
  expect(assign).not.toHaveBeenCalled()
  expect(tabProfile()).toEqual(real)

  writes.resolve()
  await vi.waitFor(() => expect(assign).toHaveBeenCalledOnce())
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

it('starts over when Back brings the page back after it has left', async () => {
  const reload = vi.fn<() => void>()
  vi.stubGlobal('location', { assign, reload })
  exitProfile()
  await vi.waitFor(() => expect(assign).toHaveBeenCalledOnce())
  // Nothing of the profile is on the page that the browser keeps.
  expect(document.body.hidden).toBe(true)

  dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))

  expect(reload).toHaveBeenCalled()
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
