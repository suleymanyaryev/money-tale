import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ScanningEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import type { AskFetch } from './ask-endpoint'
import { readReceipt } from './read-receipt'
import { wires } from './test-wires'

const connection: Omit<ScanningEndpoint, 'style'> = {
  baseUrl: 'https://ai.example/v1',
  key: 'sk-1',
  model: 'reader-2',
  effort: null,
  maxTokens: null,
  extraHeaders: {},
}
const names = { items: ['milk'], products: [], categories: ['Food'], shops: ['Kerwen'] }
const photos = [{ mediaType: 'image/jpeg', base64: 'AAAA' }]
const reading = {
  shop: 'Kerwen',
  date: '2026-12-20',
  total: '70,80',
  lines: [
    {
      printed_text: 'Süýt',
      quantity: '2',
      unit: null,
      size: null,
      unit_price: '35,40',
      amount: '70,80',
      discount: null,
      price_before_discount: null,
      unsure: [],
      suggestion: null,
    },
  ],
  receipt_discount: null,
  unplaced: [],
  unsure: [],
}
const good = JSON.stringify(reading)

/** Answers each request with the next of these, and keeps the requests. */
function fetchOf(...answers: (() => Response)[]) {
  return vi.fn<AskFetch>(() => {
    const answer = answers.shift()
    return answer ? Promise.resolve(answer()) : Promise.reject(new Error('one request too many'))
  })
}

const messagesOf = (fetch: ReturnType<typeof fetchOf>, request: number) =>
  (JSON.parse(fetch.mock.calls[request]![1].body as string) as { messages: unknown[] }).messages

/** Rejects as the fetch of the desktop app does, whose error has no name of its own. */
const cancelled = () => new Error('Request cancelled')

/** Never answers, and ends only when its signal does. */
const silent = () =>
  vi.fn<AskFetch>(
    (_url, { signal }) =>
      new Promise((_resolve, reject) => {
        signal!.addEventListener('abort', () => reject(cancelled()))
      }),
  )

/** Answers, sends the start of a reply, and then nothing more until its signal ends it. */
const stuck = () =>
  vi.fn<AskFetch>((_url, { signal }) =>
    Promise.resolve(
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('data: {"choi'))
            signal!.addEventListener('abort', () => controller.error(cancelled()))
          },
        }),
      ),
    ),
  )

describe.each(wires)('in the $style style', (wire) => {
  const endpoint: ScanningEndpoint = { style: wire.style, ...connection }

  /** A streamed reply, a few letters in each event and a few bytes in each chunk, so that both are cut anywhere. */
  function streamed(text: string, cutOff = false) {
    const pieces = text.match(/[^]{1,7}/g) ?? []
    const events = [wire.start, ...pieces.map((piece) => wire.text(piece)), wire.end(cutOff)]
    const bytes = new TextEncoder().encode(events.join(''))
    return new Response(
      new ReadableStream({
        start(controller) {
          for (let at = 0; at < bytes.length; at += 5) {
            controller.enqueue(bytes.slice(at, at + 5))
          }
          controller.close()
        },
      }),
    )
  }

  const read = (
    fetch: AskFetch,
    stop = new AbortController().signal,
    limit = new AbortController().signal,
  ) => readReceipt({ fetch, endpoint, photos, names, stop, limit })

  describe('reading a receipt', () => {
    it('gives the reading of a good reply, with one request to the endpoint', async () => {
      const fetch = fetchOf(() => streamed(good))
      expect(await read(fetch)).toEqual({ ok: true, reading })
      expect(fetch).toHaveBeenCalledTimes(1)
      expect(fetch.mock.calls[0]![0]).toBe(wire.questionUrl)
      expect(fetch.mock.calls[0]![1].body).toContain(`${wire.imageStart('image/jpeg')}AAAA`)
      expect(fetch.mock.calls[0]![1].body).toContain('Kerwen')
    })

    it('takes a reply whose last event has no line end', async () => {
      const event = wire.text(good).trimEnd()
      expect(await read(fetchOf(() => new Response(event)))).toEqual({ ok: true, reading })
    })

    it('sends a reply in a wrong format back once, with the reason, and takes the second', async () => {
      const wrong = JSON.stringify({ ...reading, total: 70.8 })
      const fetch = fetchOf(
        () => streamed(wrong),
        () => streamed(good),
      )
      expect(await read(fetch)).toEqual({ ok: true, reading })
      expect(messagesOf(fetch, 1)).toEqual([
        ...messagesOf(fetch, 0),
        { role: 'assistant', content: wire.textContent(wrong) },
        {
          role: 'user',
          content: wire.textContent(
            expect.stringContaining('"total" must be a string or null.') as string,
          ),
        },
      ])
    })
  })

  describe('a scan fails', () => {
    it('after two replies in a wrong format, the first of them empty', async () => {
      const fetch = fetchOf(
        () => streamed(''),
        () => streamed('I cannot read this.'),
      )
      expect(await read(fetch)).toEqual({
        ok: false,
        reason: 'The model replied twice in a format that the app cannot read.',
      })
      expect(fetch).toHaveBeenCalledTimes(2)
      expect(messagesOf(fetch, 1)[1]).toEqual({
        role: 'assistant',
        content: wire.textContent('(empty)'),
      })
    })

    it('with no answer, and does not ask again', async () => {
      const fetch = vi.fn<AskFetch>(() => Promise.reject(new TypeError('Failed to fetch')))
      expect(await read(fetch)).toEqual({
        ok: false,
        reason: 'The endpoint did not answer. Check the connection and the base URL.',
      })
      expect(fetch).toHaveBeenCalledTimes(1)
    })

    it('with the error of the endpoint, and does not ask again', async () => {
      const fetch = fetchOf(
        () => new Response('{"error":{"message":"Insufficient credits"}}', { status: 402 }),
      )
      expect(await read(fetch)).toEqual({
        ok: false,
        reason: 'The endpoint answered with an error (402): Insufficient credits.',
      })
      expect(fetch).toHaveBeenCalledTimes(1)
    })

    it('with the error of the endpoint when it refuses the effort level', async () => {
      const set = { effort: 'xhigh', maxTokens: 8000, extraHeaders: { 'X-Session': 'a' } }
      const body = '{"error":{"message":"Unsupported value: xhigh"}}'
      const fetch = fetchOf(() => new Response(body, { status: 400 }))
      const { signal } = new AbortController()
      expect(
        await readReceipt({
          fetch,
          endpoint: { ...endpoint, ...set },
          photos,
          names,
          stop: signal,
          limit: signal,
        }),
      ).toEqual({
        ok: false,
        reason: 'The endpoint answered with an error (400): Unsupported value: xhigh.',
      })
      const [, sent] = fetch.mock.calls[0]!
      expect(sent.body).toMatch(/effort":"xhigh"/)
      expect(sent.body).toContain('"max_tokens":8000')
      expect(sent.headers).toMatchObject({ 'x-session': 'a' })
    })

    it('with an error that comes in the middle of the reply', async () => {
      const events = [wire.start, wire.text('{"shop"'), wire.error('Overloaded')]
      const fetch = fetchOf(() => new Response(events.join('')))
      expect(await read(fetch)).toEqual({
        ok: false,
        reason: 'The endpoint answered with an error: Overloaded.',
      })
      expect(fetch).toHaveBeenCalledTimes(1)
    })

    it.each([
      ['with a status', () => new Response('{"error":{"message":"No sk-1"}}', { status: 400 })],
      ['in the middle of the reply', () => new Response(wire.start + wire.error('No sk-1'))],
    ])('with an error that repeats the key %s, and does not show it', async (_how, answer) => {
      const result = await read(fetchOf(answer))
      expect(JSON.stringify(result)).toContain('The endpoint answered with an error')
      expect(JSON.stringify(result)).not.toContain('sk-1')
    })

    it.each(wire.refusals)(
      'when the model refuses %s, and does not ask again',
      async (_how, end) => {
        const fetch = fetchOf(() => new Response(wire.start + wire.text('{"shop"') + end))
        expect(await read(fetch)).toEqual({
          ok: false,
          reason: 'The model refused to read this photo.',
        })
        expect(fetch).toHaveBeenCalledTimes(1)
      },
    )

    it('with a reply cut off at the cap, and does not ask again', async () => {
      const fetch = fetchOf(() => streamed(good.slice(0, 40), true))
      expect(await read(fetch)).toEqual({
        ok: false,
        reason: 'The reply was cut off at the cap on its tokens.',
      })
      expect(fetch).toHaveBeenCalledTimes(1)
    })
  })

  describe('a scan that is ended', () => {
    beforeEach(() => {
      vi.useFakeTimers()
    })
    afterEach(() => {
      vi.useRealTimers()
    })

    describe.each([
      ['before the reply', silent],
      ['in the middle of the reply', stuck],
    ])('%s', (_when, fetchThatWaits) => {
      it('by Stop aborts the request and is neither a reading nor a failure', async () => {
        const stop = new AbortController()
        const fetch = fetchThatWaits()
        const scan = read(fetch, stop.signal)
        await vi.advanceTimersByTimeAsync(1000)
        stop.abort()
        expect(await scan).toBeUndefined()
        expect(fetch.mock.calls[0]![1].signal!.aborted).toBe(true)
      })

      it('by the time limit fails with its own sentence', async () => {
        const limit = new AbortController()
        const fetch = fetchThatWaits()
        const scan = read(fetch, undefined, limit.signal)
        await vi.advanceTimersByTimeAsync(1000)
        expect(fetch.mock.calls[0]![1].signal!.aborted).toBe(false)
        limit.abort()
        expect(await scan).toEqual({ ok: false, reason: 'The scan took longer than 3 minutes.' })
        expect(fetch).toHaveBeenCalledTimes(1)
      })
    })

    it('by the time limit in the second request too', async () => {
      const limit = new AbortController()
      const fetch = silent().mockImplementationOnce(() => Promise.resolve(streamed('no')))
      const scan = read(fetch, undefined, limit.signal)
      await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2))
      limit.abort()
      expect(await scan).toEqual({ ok: false, reason: 'The scan took longer than 3 minutes.' })
      expect(fetch).toHaveBeenCalledTimes(2)
    })

    it('by Stop just as the reply arrives gives no reading', async () => {
      const stop = new AbortController()
      const scan = read(() => {
        stop.abort()
        return Promise.resolve(streamed(good))
      }, stop.signal)
      expect(await scan).toBeUndefined()
    })
  })
})
