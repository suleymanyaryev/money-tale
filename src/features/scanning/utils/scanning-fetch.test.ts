import { afterEach, expect, it, vi } from 'vitest'
import { scanningFetch } from './scanning-fetch'

const build = vi.hoisted(() => ({ isDesktopApp: false }))
vi.mock('@/shared/desktop/is-desktop-app', () => ({
  get isDesktopApp() {
    return build.isDesktopApp
  },
}))
vi.mock('@/shared/desktop/fetch-through-core', () => ({
  fetchThroughCore: () => Promise.resolve(new Response('the core')),
}))

afterEach(() => {
  build.isDesktopApp = false
  vi.restoreAllMocks()
})

it.each([
  ['the page in the web app', false, 'the page'],
  ['the core in the desktop app', true, 'the core'],
])('sends from %s', async (_, isDesktopApp, sender) => {
  build.isDesktopApp = isDesktopApp
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('the page'))

  const response = await scanningFetch('https://ai.example/v1/models', { method: 'GET' })

  expect(await response.text()).toBe(sender)
})
