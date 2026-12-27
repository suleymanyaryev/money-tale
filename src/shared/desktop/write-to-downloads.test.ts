import { BaseDirectory } from '@tauri-apps/api/path'
import { clearMocks } from '@tauri-apps/api/mocks'
import { afterEach, expect, it, vi } from 'vitest'
import { mockBridge, type TextWrite } from './test-bridge'
import { writeToDownloads } from './write-to-downloads'

afterEach(() => {
  vi.restoreAllMocks()
  clearMocks()
})

/** Answers as the file plugin does for a folder that holds these files. */
function mockDownloads(files: Record<string, string>, beforeWrite = () => {}) {
  mockBridge((command, payload) => {
    if (command === 'plugin:fs|exists') {
      const { path, options } = payload as { path: string; options: { baseDir: number } }
      expect(options.baseDir).toBe(BaseDirectory.Download)
      return Object.hasOwn(files, path)
    }
    if (command === 'plugin:fs|write_text_file') {
      const { path, options, text } = payload as TextWrite
      expect(options?.baseDir).toBe(BaseDirectory.Download)
      beforeWrite()
      if (options?.createNew && Object.hasOwn(files, path)) {
        throw new Error('File exists (os error 17)')
      }
      files[path] = text
      return
    }
    throw new Error(`Not expected: ${command}`)
  })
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
