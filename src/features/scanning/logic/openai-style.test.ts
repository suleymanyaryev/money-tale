import { expect, it } from 'vitest'
import { openaiStyle } from './openai-style'

const { readEvent } = openaiStyle

it.each([
  ['{"choices":[{"delta":{"content":"{\\"shop\\""},"finish_reason":null}]}', '{"shop"', false],
  ['{"choices":[{"delta":{"role":"assistant","content":null}}]}', '', false],
  ['{"choices":[{"delta":{"reasoning_content":"Let me see"}}]}', '', false],
  ['{"choices":[{"delta":{},"finish_reason":"stop"}]}', '', false],
  ['{"choices":[{"delta":{"content":"}","refusal":null},"finish_reason":null}]}', '}', false],
  ['{"choices":[{"delta":{"content":"}"},"finish_reason":"length"}]}', '}', true],
  // The last event may hold only what the reply cost.
  ['{"choices":[],"usage":{"total_tokens":12}}', '', false],
  ['[DONE]', '', false],
])('reads the event %s', (data, text, cutOff) => {
  const part = readEvent(data, 'sk-1')
  expect({ text: part.text ?? '', cutOff: part.cutOff ?? false }).toEqual({ text, cutOff })
  expect(part.error).toBeUndefined()
})

it('reads an error that breaks the reply off', () => {
  expect(readEvent('{"error":{"message":"Overloaded","code":502}}', 'sk-1').error).toBe(
    'The endpoint answered with an error: Overloaded.',
  )
})
