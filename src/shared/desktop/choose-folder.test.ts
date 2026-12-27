import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { afterEach, expect, it } from 'vitest'
import { chooseFolder } from './choose-folder'

afterEach(clearMocks)

it.each([
  ['the chosen folder', '/Volumes/Диск/Backups'],
  ['nothing after Cancel', null],
])('asks for one folder, and answers %s', async (_, answer) => {
  const asked: unknown[] = []
  mockIPC((command, payload) => {
    asked.push([command, (payload as { options: unknown }).options])
    return answer
  })

  expect(await chooseFolder()).toBe(answer)

  // Without `recursive`, the folder of a profile inside the chosen one would be refused.
  expect(asked).toEqual([['plugin:dialog|open', { directory: true, recursive: true }]])
})
