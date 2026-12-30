import { describe, expect, it } from 'vitest'
import type { ScanningEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import type { Message } from './api-style'
import { chatRequest } from './chat-request'
import { scanPrompt } from './prompt'

const endpoint: ScanningEndpoint = {
  style: 'openai',
  baseUrl: 'https://ai.example/v1',
  key: 'sk-1',
  model: 'reader-2',
  effort: null,
  maxTokens: null,
  extraHeaders: {},
}
const photos = [
  { mediaType: 'image/jpeg', base64: 'AAAA' },
  { mediaType: 'image/png', base64: 'BBBB' },
]
const question: Message[] = [{ role: 'user', text: 'Read this.', photos }]
const bodyOf = (change: Partial<ScanningEndpoint> = {}, messages = question) =>
  JSON.parse(chatRequest({ ...endpoint, ...change }, messages).body) as Record<string, unknown>

describe('a request in the OpenAI style', () => {
  it('goes to chat/completions with the key', () => {
    const { url, method, headers } = chatRequest(endpoint, question)
    expect({ url, method, headers }).toEqual({
      url: 'https://ai.example/v1/chat/completions',
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer sk-1' },
    })
  })

  it('takes a base URL that ends in a slash', () => {
    expect(chatRequest({ ...endpoint, baseUrl: 'http://localhost:1234/v1/' }, question).url).toBe(
      'http://localhost:1234/v1/chat/completions',
    )
  })

  it('holds the model, the cap, all photos and the text, and asks for a streamed reply', () => {
    expect(bodyOf()).toEqual({
      model: 'reader-2',
      stream: true,
      max_tokens: 16_000,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,AAAA' } },
            { type: 'image_url', image_url: { url: 'data:image/png;base64,BBBB' } },
            { type: 'text', text: 'Read this.' },
          ],
        },
      ],
    })
  })

  it('sends a message with no photo as plain text', () => {
    const messages: Message[] = [...question, { role: 'assistant', text: '{}' }]
    expect(bodyOf({}, messages).messages).toMatchObject([
      { role: 'user' },
      { role: 'assistant', content: '{}' },
    ])
  })

  it('sends the cap that was set', () => {
    expect(bodyOf({ maxTokens: 4000 })).toMatchObject({ max_tokens: 4000 })
  })

  it('names the cap as the endpoint of OpenAI itself wants it', () => {
    const body = bodyOf({ baseUrl: 'https://api.openai.com/v1' })
    expect(body).toMatchObject({ max_completion_tokens: 16_000 })
    expect(body).not.toHaveProperty('max_tokens')
  })

  it('sends no effort for "Provider default"', () => {
    expect(JSON.stringify(bodyOf())).not.toContain('effort')
  })

  it.each(['low', 'medium', 'high', 'xhigh'])('sends the effort level %s', (effort) => {
    expect(bodyOf({ effort })).toMatchObject({ reasoning_effort: effort })
  })

  it('adds the extra headers, which replace one of its own whatever their case', () => {
    const extraHeaders = { 'X-Session': 'abc', Authorization: 'Basic xyz' }
    expect(chatRequest({ ...endpoint, extraHeaders }, question).headers).toEqual({
      'content-type': 'application/json',
      authorization: 'Basic xyz',
      'x-session': 'abc',
    })
  })
})

describe('a request in the Anthropic style', () => {
  const anthropic: ScanningEndpoint = { ...endpoint, style: 'anthropic' }
  const anthropicBody = (change: Partial<ScanningEndpoint> = {}, messages = question) =>
    bodyOf({ style: 'anthropic', ...change }, messages)

  it('goes to messages with the key, the version and the opt-in of a browser', () => {
    const { url, method, headers } = chatRequest(anthropic, question)
    expect({ url, method, headers }).toEqual({
      url: 'https://ai.example/v1/messages',
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': 'sk-1',
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
    })
  })

  // The whole body, so no temperature, top_p, top_k or effort.
  it('holds the model, the cap, all photos and the text, asks for a streamed reply, and nothing else', () => {
    expect(anthropicBody()).toEqual({
      model: 'reader-2',
      stream: true,
      max_tokens: 16_000,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'AAAA' } },
            { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'BBBB' } },
            { type: 'text', text: 'Read this.' },
          ],
        },
      ],
    })
  })

  it('sends a message with no photo as a text', () => {
    const messages: Message[] = [...question, { role: 'assistant', text: '{}' }]
    expect(anthropicBody({}, messages).messages).toMatchObject([
      { role: 'user' },
      { role: 'assistant', content: [{ type: 'text', text: '{}' }] },
    ])
  })

  it('sends the cap that was set', () => {
    expect(anthropicBody({ maxTokens: 4000 })).toMatchObject({ max_tokens: 4000 })
  })

  it.each(['low', 'medium', 'high', 'xhigh', 'max'])('sends the effort level %s', (effort) => {
    expect(anthropicBody({ effort })).toMatchObject({ output_config: { effort } })
  })

  it('adds the extra headers, which replace one of its own whatever their case', () => {
    const extraHeaders = { 'X-Session': 'abc', 'Anthropic-Version': '2026-10-21' }
    expect(chatRequest({ ...anthropic, extraHeaders }, question).headers).toEqual({
      'content-type': 'application/json',
      'x-api-key': 'sk-1',
      'anthropic-version': '2026-10-21',
      'anthropic-dangerous-direct-browser-access': 'true',
      'x-session': 'abc',
    })
  })
})

it.each(['openai', 'anthropic'] as const)(
  'a scan in the %s style sends the four lists of names, and no amount, person or note',
  (style) => {
    const data = {
      items: ['milk'],
      products: ['Näzli'],
      categories: ['Food'],
      shops: ['Kerwen'],
      people: ['Merdan'],
      notes: ['for the party'],
      amounts: [987_654],
    }
    const { body } = chatRequest({ ...endpoint, style }, [
      { role: 'user', text: scanPrompt(data), photos },
    ])
    for (const name of ['milk', 'Näzli', 'Food', 'Kerwen']) {
      expect(body).toContain(name)
    }
    for (const kept of ['Merdan', 'for the party', '987654']) {
      expect(body).not.toContain(kept)
    }
  },
)
