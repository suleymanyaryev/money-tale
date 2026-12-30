import { expect, it } from 'vitest'
import { endpointError, messageIn } from './endpoint-error'

it.each([
  ['{"error":{"message":"No such model","code":404}}', 'No such model'],
  ['{"error":"model not found"}', 'model not found'],
  ['{"object":"error","message":"Unauthorized"}', 'Unauthorized'],
  [
    '{"error":{"message":"Provider returned error","metadata":{"raw":"The model is busy."}}}',
    'The model is busy.',
  ],
  [
    String.raw`{"error":{"message":"Provider returned error","metadata":{"raw":"{\"error\":{\"message\":\"No images\"}}"}}}`,
    'No images',
  ],
  [
    '{"error":{"message":"Provider returned error","metadata":{"raw":"<html>"}}}',
    'Provider returned error',
  ],
  [
    '{"error":{"message":"Provider returned error","metadata":{"raw":"{}"}}}',
    'Provider returned error',
  ],
  ['{"error":{"message":"No credit","metadata":{"raw":5}}}', 'No credit'],
  ['{"error":null}', undefined],
  ['{"error":{"code":5}}', undefined],
  ['null', undefined],
  ['<html>Bad gateway</html>', undefined],
])('finds the message in %s', (body, message) => {
  expect(messageIn(body)).toBe(message)
})

it.each([
  [undefined, 502, 'The endpoint answered with an error (502).'],
  ['No such model', 404, 'The endpoint answered with an error (404): No such model.'],
  ['Try again later.', 429, 'The endpoint answered with an error (429): Try again later.'],
  ['Overloaded!', undefined, 'The endpoint answered with an error: Overloaded!'],
])('writes the error "%s" with the status %s as a sentence', (message, status, sentence) => {
  expect(endpointError(message, 'sk-1', status)).toBe(sentence)
})

it('cuts a very long message short', () => {
  expect(endpointError('x'.repeat(5000), 'sk-1', 400)).toBe(
    `The endpoint answered with an error (400): ${'x'.repeat(300)}…`,
  )
})

it('never has the key, also when the message is cut inside it', () => {
  const key = 'sk-made-up-key'
  expect(endpointError(`Key ${key} is wrong: ${key}`, key, 400)).toBe(
    'The endpoint answered with an error (400): Key … is wrong: …',
  )
  expect(endpointError('x'.repeat(295) + key, key)).not.toContain('sk-')
})

it('leaves the message whole without a key', () => {
  expect(endpointError('Busy', '')).toBe('The endpoint answered with an error: Busy.')
})
