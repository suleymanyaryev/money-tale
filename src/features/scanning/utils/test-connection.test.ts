import { describe, expect, it, vi } from 'vitest'
import type { ScanningEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import type { AskFetch } from './ask-endpoint'
import { testConnection } from './test-connection'
import { wires } from './test-wires'

const connection: Omit<ScanningEndpoint, 'style'> = {
  baseUrl: 'https://ai.example/v1/',
  key: 'sk-1',
  model: '',
  effort: null,
  maxTokens: null,
  extraHeaders: { 'X-Session': 'a' },
}

const askIn = (style: ScanningEndpoint['style'], fetch: AskFetch) =>
  testConnection(fetch, { style, ...connection }, new AbortController().signal)
/** A passed test with these models, of whose effort levels the list says nothing. */
const offering = (...ids: string[]) => ({ ok: true, models: ids.map((id) => ({ id })) })
const answering = (body: string, status = 200) =>
  vi.fn<AskFetch>(() => Promise.resolve(new Response(body, { status })))

describe.each(wires)('the connection test in the $style style', ({ style, keyHeaders }) => {
  const endpoint: ScanningEndpoint = { style, ...connection }
  const test = (fetch: AskFetch) => askIn(style, fetch)

  it('asks for the list of models with the key and the extra headers', async () => {
    const fetch = answering('{"data":[]}')
    await test(fetch)
    expect(fetch).toHaveBeenCalledTimes(1)
    const [url, { method, headers }] = fetch.mock.calls[0]!
    expect(url).toBe('https://ai.example/v1/models')
    expect(method).toBe('GET')
    expect(headers).toMatchObject({ ...keyHeaders, 'x-session': 'a' })
  })

  it('gives every model of a list that says nothing about images', async () => {
    const list = '{"object":"list","data":[{"id":"reader-2","object":"model"},{"id":"small-1"}]}'
    expect(await test(answering(list))).toEqual(offering('reader-2', 'small-1'))
  })

  it.each([
    ['an empty list', '{"data":[]}'],
    ['another shape', '{"models":"none"}'],
    ['entries with no id', '{"data":[null,{"name":"x"}]}'],
    ['null', 'null'],
    ['a page', '<html>Welcome</html>'],
    ['nothing', ''],
  ])('passes with no models when the endpoint answers with %s', async (_what, body) => {
    expect(await test(answering(body))).toEqual(offering())
  })

  it.each([401, 403])('tells a wrong key by the status %i', async (status) => {
    expect(await test(answering('{"error":{"message":"Unauthorized"}}', status))).toEqual({
      ok: false,
      reason: `The endpoint did not accept the key (${status}).`,
    })
  })

  it('gives another error of the endpoint', async () => {
    expect(await test(answering('{"error":{"message":"Not found"}}', 404))).toEqual({
      ok: false,
      reason: 'The endpoint answered with an error (404): Not found.',
    })
  })

  it('leaves the key out of an error that repeats it', async () => {
    expect(await test(answering('{"error":{"message":"No rights for sk-1"}}', 400))).toEqual({
      ok: false,
      reason: 'The endpoint answered with an error (400): No rights for …',
    })
  })

  it('asks nothing of a base URL with no scheme, which would be a page of the app', async () => {
    const fetch = answering('<html>Money Tale</html>')
    const { signal } = new AbortController()
    expect(await testConnection(fetch, { ...endpoint, baseUrl: 'ai.example/v1' }, signal)).toEqual({
      ok: false,
      reason: 'The endpoint did not answer. Check the connection and the base URL.',
    })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('says when there is no answer', async () => {
    expect(await test(() => Promise.reject(new TypeError('Failed to fetch')))).toEqual({
      ok: false,
      reason: 'The endpoint did not answer. Check the connection and the base URL.',
    })
  })
})

describe('the list of models', () => {
  it('of the OpenAI style leaves out a model that it says cannot read images', async () => {
    const list = JSON.stringify({
      data: [
        { id: 'router-sees', architecture: { input_modalities: ['text', 'image'] } },
        { id: 'router-blind', architecture: { input_modalities: ['text'] } },
        { id: 'mistral-sees', capabilities: { vision: true } },
        { id: 'mistral-blind', capabilities: { vision: false } },
        { id: 'says-nothing', architecture: null, capabilities: {} },
      ],
    })
    expect(await askIn('openai', answering(list))).toEqual(
      offering('router-sees', 'mistral-sees', 'says-nothing'),
    )
  })

  it('of the Anthropic style leaves out a model that it says cannot read images', async () => {
    const list = JSON.stringify({
      data: [
        { id: 'sees', capabilities: { image_input: { supported: true } } },
        { id: 'blind', capabilities: { image_input: { supported: false } } },
        { id: 'says-null', capabilities: null },
        { id: 'says-nothing' },
      ],
      has_more: false,
      last_id: 'says-nothing',
    })
    expect(await askIn('anthropic', answering(list))).toEqual(
      offering('sees', 'says-null', 'says-nothing'),
    )
  })
})

const effortsIn = async (style: ScanningEndpoint['style'], data: object[]) => {
  const result = await askIn(style, answering(JSON.stringify({ data })))
  return result.ok && Object.fromEntries(result.models.map(({ id, efforts }) => [id, efforts]))
}
const withEffort = (id: string, effort: unknown) => ({ id, capabilities: { effort } })

describe('the effort levels in a list', () => {
  it('of the OpenAI style are the fields of OpenRouter and of Mistral', async () => {
    const list = [
      { id: 'router', reasoning: { supported_efforts: ['high', 'medium', 'low', 'none'] } },
      { id: 'mistral', reasoning_efforts: ['high', 'none'] },
      { id: 'no-levels', reasoning_efforts: [] },
      { id: 'says-null', reasoning: { supported_efforts: null } },
      { id: 'says-nothing', reasoning: null },
    ]
    expect(await effortsIn('openai', list)).toEqual({
      router: ['high', 'medium', 'low', 'none'],
      mistral: ['high', 'none'],
      'no-levels': [],
      'says-null': undefined,
      'says-nothing': undefined,
    })
  })

  it('of the Anthropic style are the capabilities that are supported', async () => {
    const yes = { supported: true }
    const no = { supported: false }
    const list = [
      withEffort('all', {
        supported: true,
        low: yes,
        medium: yes,
        high: yes,
        max: yes,
        xhigh: yes,
      }),
      withEffort('some', {
        supported: true,
        low: yes,
        medium: yes,
        high: no,
        max: yes,
        xhigh: null,
      }),
      withEffort('none', { supported: false, low: no, medium: no, high: no, max: no, xhigh: null }),
      withEffort('says-null', null),
      { id: 'no-capabilities', capabilities: null },
    ]
    expect(await effortsIn('anthropic', list)).toEqual({
      all: ['low', 'medium', 'high', 'max', 'xhigh'],
      some: ['low', 'medium', 'max'],
      none: [],
      'says-null': undefined,
      'no-capabilities': undefined,
    })
  })
})

const page = (ids: string[], hasMore: boolean) =>
  Response.json({ data: ids.map((id) => ({ id })), has_more: hasMore, last_id: ids.at(-1) })
/** Answers with the page that follows the model in the address. */
const paged = (pages: Record<string, () => Response>) =>
  vi.fn<AskFetch>((url) =>
    Promise.resolve(pages[new URL(url).searchParams.get('after_id') ?? '']!()),
  )

describe('a list of models in pages', () => {
  it('is read to its end, always from the endpoint and with the key', async () => {
    const fetch = paged({
      '': () => page(['a', 'maker/b&c'], true),
      'maker/b&c': () => page(['d'], true),
      d: () => page(['e'], false),
    })
    expect(await askIn('anthropic', fetch)).toEqual(offering('a', 'maker/b&c', 'd', 'e'))
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      'https://ai.example/v1/models',
      'https://ai.example/v1/models?after_id=maker%2Fb%26c',
      'https://ai.example/v1/models?after_id=d',
    ])
    for (const [, { headers }] of fetch.mock.calls) {
      expect(headers).toMatchObject({ 'x-api-key': 'sk-1', 'x-session': 'a' })
    }
  })

  it('goes on after a page whose models read no images', async () => {
    const blind = { id: 'blind', capabilities: { image_input: { supported: false } } }
    const fetch = paged({
      '': () => Response.json({ data: [blind], has_more: true, last_id: 'blind' }),
      blind: () => page(['sees'], false),
    })
    expect(await askIn('anthropic', fetch)).toEqual(offering('sees'))
  })

  it('fails when a later page fails', async () => {
    const fetch = paged({
      '': () => page(['a'], true),
      a: () => new Response('{"error":{"message":"Overloaded"}}', { status: 529 }),
    })
    expect(await askIn('anthropic', fetch)).toEqual({
      ok: false,
      reason: 'The endpoint answered with an error (529): Overloaded.',
    })
  })

  it('ends when the endpoint gives the same page again', async () => {
    const fetch = paged({ '': () => page(['a', 'b'], true), b: () => page(['a', 'b'], true) })
    expect(await askIn('anthropic', fetch)).toEqual(offering('a', 'b'))
    expect(fetch).toHaveBeenCalledTimes(2)
  })
})
