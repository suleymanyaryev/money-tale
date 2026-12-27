import { clearMocks } from '@tauri-apps/api/mocks'
import { afterEach, expect, it, vi } from 'vitest'
import { mockBridge, type TextWrite } from './test-bridge'
import { saveTextFile } from './save-text-file'

afterEach(() => {
  vi.restoreAllMocks()
  clearMocks()
})

function mockSaveWindow(answer: string | null, write = () => {}) {
  const proposed: unknown[] = []
  const files: Record<string, string> = {}
  mockBridge((command, payload) => {
    if (command === 'plugin:dialog|save') {
      proposed.push((payload as { options: { defaultPath: string } }).options.defaultPath)
      return answer
    }
    if (command === 'plugin:fs|write_text_file') {
      write()
      const { path, text } = payload as TextWrite
      files[path] = text
      return
    }
    throw new Error(`Not expected: ${command}`)
  })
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
