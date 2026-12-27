import { BaseDirectory } from '@tauri-apps/api/path'
import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { afterEach, expect, it, vi } from 'vitest'
import { writeToDownloads } from './write-to-downloads'

afterEach(() => {
  vi.restoreAllMocks()
  clearMocks()
})

interface Bridge {
  invoke: (
    command: string,
    payload: unknown,
    options?: { headers: { path: string; options: string } },
  ) => unknown
}

/** Answers as the file plugin does for a folder that holds these files. */
function mockDownloads(files: Record<string, string>, beforeWrite = () => {}) {
  mockIPC((command, payload) => {
    if (command === 'plugin:fs|exists') {
      const { path, options } = payload as { path: string; options: { baseDir: number } }
      expect(options.baseDir).toBe(BaseDirectory.Download)
      return Object.hasOwn(files, path)
    }
    if (command === 'plugin:fs|write_text_file') {
      // The mock does not hand on the headers, and the path and the options are in them.
      const { headers } = invoke.mock.lastCall![2]!
      const path = decodeURIComponent(headers.path)
      const { baseDir, createNew } = JSON.parse(headers.options) as Record<string, unknown>
      expect(baseDir).toBe(BaseDirectory.Download)
      beforeWrite()
      if (createNew && Object.hasOwn(files, path)) {
        throw new Error('File exists (os error 17)')
      }
      files[path] = new TextDecoder().decode(payload as Uint8Array)
      return
    }
    throw new Error(`Not expected: ${command}`)
  })
  const bridge = (globalThis as unknown as { __TAURI_INTERNALS__: Bridge }).__TAURI_INTERNALS__
  const invoke = vi.spyOn(bridge, 'invoke')
}

it('writes the text into Downloads under the name', async () => {
  const files = {}
  mockDownloads(files)

  expect(await writeToDownloads('copy.json', 'ýüň, Наличные')).toBe('copy.json')

  expect(files).toEqual({ 'copy.json': 'ýüň, Наличные' })
})

it('adds the first free number to a name that is taken, and leaves the old files', async () => {
  const files = { 'copy.json': 'first', 'copy-2.json': 'second' }
  mockDownloads(files)

  expect(await writeToDownloads('copy.json', 'third')).toBe('copy-3.json')

  expect(files).toEqual({ 'copy.json': 'first', 'copy-2.json': 'second', 'copy-3.json': 'third' })
})

it('fails when the name is taken in the last moment, and leaves that file', async () => {
  const files: Record<string, string> = {}
  mockDownloads(files, () => {
    files['copy.json'] = 'of another app'
  })

  await expect(writeToDownloads('copy.json', 'mine')).rejects.toThrow('File exists')

  expect(files).toEqual({ 'copy.json': 'of another app' })
})
