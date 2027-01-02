import { beforeEach, expect, it, vi } from 'vitest'
import { findAppUpdate } from './app-update'

type Event =
  | { event: 'Started'; data: { contentLength?: number } }
  | { event: 'Progress'; data: { chunkLength: number } }
  | { event: 'Finished' }

const steps = vi.hoisted(() => [] as string[])
const note = vi.hoisted(() => (step: string) => {
  steps.push(step)
  return Promise.resolve()
})
const release = vi.hoisted(() => ({
  events: [] as Event[],
  update: undefined as { version: string } | undefined,
}))
vi.mock('@tauri-apps/plugin-updater', () => ({
  check: () =>
    Promise.resolve(
      release.update && {
        ...release.update,
        download: (onEvent: (event: Event) => void) => {
          steps.push('download')
          for (const event of release.events) {
            onEvent(event)
          }
          return Promise.resolve()
        },
        install: () => note('install'),
      },
    ),
}))
vi.mock('@tauri-apps/plugin-process', () => ({
  relaunch: () => note('restart'),
}))

const backUp = () => note('backup')

beforeEach(() => {
  steps.length = 0
  release.update = { version: '0.5.0' }
  release.events = []
})

it('is nothing when the release is no newer', async () => {
  release.update = undefined

  expect(await findAppUpdate()).toBeUndefined()
})

it('downloads, then runs what comes before the restart, installs and opens the app again', async () => {
  const update = await findAppUpdate()
  expect(update).toHaveProperty('version', '0.5.0')

  await update!.install(() => {}, backUp)

  expect(steps).toEqual(['download', 'backup', 'install', 'restart'])
})

it('tells the share that is downloaded, or nothing when the size is not known', async () => {
  const shares: (number | undefined)[] = []
  const chunks: Event[] = [
    { event: 'Progress', data: { chunkLength: 250 } },
    { event: 'Progress', data: { chunkLength: 750 } },
    { event: 'Finished' },
  ]
  const update = await findAppUpdate()
  const tell = (share: number | undefined) => {
    shares.push(share)
  }

  release.events = [{ event: 'Started', data: { contentLength: 1000 } }, ...chunks]
  await update!.install(tell, backUp)
  release.events = [{ event: 'Started', data: {} }, ...chunks]
  await update!.install(tell, backUp)

  expect(shares).toEqual([0.25, 1, undefined, undefined])
})
