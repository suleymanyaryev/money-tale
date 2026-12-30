import { expect, it } from 'vitest'
import { anthropicStyle } from './anthropic-style'

const { readEvent } = anthropicStyle

it.each([
  ['{"type":"message_start","message":{"content":[],"stop_reason":null}}', '', false],
  ['{"type":"content_block_start","index":1,"content_block":{"type":"text","text":""}}', '', false],
  ['{"type":"ping"}', '', false],
  [
    '{"type":"content_block_delta","index":0,"delta":{"type":"thinking_delta","thinking":"Let me see"}}',
    '',
    false,
  ],
  [
    '{"type":"content_block_delta","index":0,"delta":{"type":"signature_delta","signature":"Eq"}}',
    '',
    false,
  ],
  [
    '{"type":"content_block_delta","index":1,"delta":{"type":"text_delta","text":"{\\"shop\\""}}',
    '{"shop"',
    false,
  ],
  [
    '{"type":"message_delta","delta":{"stop_reason":"end_turn"},"usage":{"output_tokens":12}}',
    '',
    false,
  ],
  [
    '{"type":"message_delta","delta":{"stop_reason":"max_tokens"},"usage":{"output_tokens":12}}',
    '',
    true,
  ],
  ['{"type":"message_stop"}', '', false],
])('reads the event %s', (data, text, cutOff) => {
  const part = readEvent(data, 'sk-1')
  expect({ text: part.text ?? '', cutOff: part.cutOff ?? false }).toEqual({ text, cutOff })
  expect(part.error).toBeUndefined()
})

it('reads an error that breaks the reply off', () => {
  const event = '{"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}'
  expect(readEvent(event, 'sk-1').error).toBe('The endpoint answered with an error: Overloaded.')
})
