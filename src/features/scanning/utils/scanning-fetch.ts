import { fetchThroughCore } from '@/shared/desktop/fetch-through-core'
import { isDesktopApp } from '@/shared/desktop/is-desktop-app'
import type { AskFetch } from './ask-endpoint'

/** The `fetch` of every request of scanning. */
export const scanningFetch: AskFetch = (url, init) =>
  isDesktopApp ? fetchThroughCore(url, init) : fetch(url, init)
