import { mockIPC } from '@tauri-apps/api/mocks'
import { vi } from 'vitest'

interface Bridge {
  invoke: (
    command: string,
    payload: unknown,
    options?: { headers: { path: string; options?: string } },
  ) => unknown
}

/** The payload that `answer` gets for `plugin:fs|write_text_file`. */
export interface TextWrite {
  path: string
  options?: { baseDir?: number; createNew?: boolean }
  text: string
}

/**
 * Tauri's mock of its bridge, for a test to answer. The mock does not hand on the headers of a call,
 * and a write of a text file has its path and options in them.
 */
export function mockBridge(answer: (command: string, payload: unknown) => unknown) {
  mockIPC((command, payload) => {
    if (command !== 'plugin:fs|write_text_file') {
      return answer(command, payload)
    }
    const { headers } = invoke.mock.lastCall![2]!
    return answer(command, {
      path: decodeURIComponent(headers.path),
      options:
        headers.options === undefined
          ? undefined
          : (JSON.parse(headers.options) as TextWrite['options']),
      text: new TextDecoder('utf-8', { ignoreBOM: true }).decode(payload as Uint8Array),
    } satisfies TextWrite)
  })
  const bridge = (globalThis as unknown as { __TAURI_INTERNALS__: Bridge }).__TAURI_INTERNALS__
  const invoke = vi.spyOn(bridge, 'invoke')
}
