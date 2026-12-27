import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { afterEach, expect, it, vi } from 'vitest'
import { saveTextFile } from './save-text-file'

afterEach(() => {
  vi.restoreAllMocks()
  clearMocks()
})

interface Bridge {
  invoke: (command: string, payload: unknown, options?: { headers: { path: string } }) => unknown
}

function mockSaveWindow(answer: string | null, write = () => {}) {
  const proposed: unknown[] = []
  const files: Record<string, string> = {}
  mockIPC((command, payload) => {
    if (command === 'plugin:dialog|save') {
      proposed.push((payload as { options: { defaultPath: string } }).options.defaultPath)
      return answer
    }
    if (command === 'plugin:fs|write_text_file') {
      write()
      // The mock does not hand on the headers, and the path is in them.
      const path = decodeURIComponent(invoke.mock.lastCall![2]!.headers.path)
      files[path] = new TextDecoder('utf-8', { ignoreBOM: true }).decode(payload as Uint8Array)
      return
    }
    throw new Error(`Not expected: ${command}`)
  })
  const bridge = (globalThis as unknown as { __TAURI_INTERNALS__: Bridge }).__TAURI_INTERNALS__
  const invoke = vi.spyOn(bridge, 'invoke')
  return { proposed, files }
}

it('writes the text, with its byte order mark, where the save window says', async () => {
  const byteOrderMark = String.fromCodePoint(0xfe_ff)
  const { proposed, files } = mockSaveWindow('/Users/me/Мои файлы/nagt.csv')

  expect(await saveTextFile('money.csv', `${byteOrderMark}nagt ýüň,Наличные`)).toBe(true)

  expect(proposed).toEqual(['money.csv'])
  expect(files).toEqual({ '/Users/me/Мои файлы/nagt.csv': `${byteOrderMark}nagt ýüň,Наличные` })
})

it('answers that nothing was saved after Cancel, and writes nothing', async () => {
  const { files } = mockSaveWindow(null)
  expect(await saveTextFile('money.csv', 'nagt')).toBe(false)
  expect(files).toEqual({})
})

it('fails when the file cannot be written', async () => {
  mockSaveWindow('/Volumes/Full/money.csv', () => {
    throw new Error('No space left on device')
  })
  await expect(saveTextFile('money.csv', 'nagt')).rejects.toThrow('No space left on device')
})
