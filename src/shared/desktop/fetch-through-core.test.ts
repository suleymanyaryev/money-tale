import { clearMocks } from '@tauri-apps/api/mocks'
import { afterEach, expect, it, vi } from 'vitest'
import { fetchThroughCore } from './fetch-through-core'
import { mockBridge } from './test-bridge'

afterEach(() => {
  vi.restoreAllMocks()
  clearMocks()
})

const url = 'https://ai.example/v1/chat/completions'

/** Answers as the HTTP plugin does, with these chunks and then nothing more. No chunks is no answer at all. */
function mockCore(chunks: string[]) {
  const commands: string[] = []
  const answer = Promise.withResolvers<object>()
  if (chunks.length > 0) {
    answer.resolve({ status: 200, statusText: 'OK', url, headers: [], rid: 2 })
  }
  const answers: Record<string, () => unknown> = {
    'plugin:http|fetch': () => 1,
    'plugin:http|fetch_send': () => answer.promise,
    'plugin:http|fetch_cancel': () => answer.reject(new Error('from the core')),
    'plugin:http|fetch_read_body': () => {
      const chunk = chunks.shift()
      const replyGoesOn = 0
      return chunk === undefined
        ? new Promise(() => {})
        : [...new TextEncoder().encode(chunk), replyGoesOn]
    },
  }
  mockBridge((command) => {
    commands.push(command)
    return answers[command]?.()
  })
  return commands
}

const ask = (signal: AbortSignal) => fetchThroughCore(url, { method: 'POST', body: '{}', signal })

it('gives each chunk as it comes, and an abort ends the rest in the core', async () => {
  const commands = mockCore(['Süýt', ' 35'])
  const stop = new AbortController()
  const { body } = await ask(stop.signal)
  const reader = body!.pipeThrough(new TextDecoderStream()).getReader()

  expect(await reader.read()).toEqual({ done: false, value: 'Süýt' })
  expect(await reader.read()).toEqual({ done: false, value: ' 35' })
  const next = reader.read()
  stop.abort()

  await expect(next).rejects.toBe('Request cancelled')
  expect(commands).toContain('plugin:http|fetch_cancel_body')
})

it('ends the request in the core on an abort before the answer', async () => {
  const commands = mockCore([])
  const stop = new AbortController()
  const response = ask(stop.signal)
  await vi.waitFor(() => expect(commands).toContain('plugin:http|fetch_send'))
  stop.abort()

  await expect(response).rejects.toThrow('Request cancelled')
  expect(commands).toContain('plugin:http|fetch_cancel')
})
