import { describe, expect, it, vi } from 'vitest'
import type { ScanningEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import type { AskFetch } from './ask-endpoint'
import { testImageReading } from './test-image-reading'
import { wires } from './test-wires'

describe.each(wires)('the image test in the $style style', (wire) => {
  const endpoint: ScanningEndpoint = {
    style: wire.style,
    baseUrl: 'https://ai.example/v1',
    key: 'sk-1',
    model: 'reader-2',
    effort: 'low',
    maxTokens: null,
    extraHeaders: { 'X-Session': 'a' },
  }

  const test = (fetch: AskFetch) => testImageReading(fetch, endpoint, new AbortController().signal)
  const replying = (content: string) =>
    vi.fn<AskFetch>(() =>
      Promise.resolve(new Response(wire.start + wire.text(content) + wire.end(false))),
    )

  it('sends the image to the model with the extra headers, and no answer in the words', async () => {
    const fetch = replying('7394')
    await test(fetch)
    expect(fetch).toHaveBeenCalledTimes(1)
    const [url, { headers, body }] = fetch.mock.calls[0]!
    expect(url).toBe(wire.questionUrl)
    expect(headers).toMatchObject({ ...wire.keyHeaders, 'x-session': 'a' })
    expect(body).toContain('"model":"reader-2"')
    expect(body).toContain(wire.imageStart('image/png'))
    expect(body).not.toContain('7394')
  })

  it.each(['7394', 'The number is **7394**.', '7,394', '7 394\n'])(
    'passes when the model reads the image: %s',
    async (reply) => {
      expect(await test(replying(reply))).toEqual({ ok: true })
    },
  )

  it.each(['', '1234', 'I cannot see an image.'])(
    'fails when the model does not read it: "%s"',
    async (reply) => {
      expect(await test(replying(reply))).toEqual({
        ok: false,
        reason: 'This model does not read images.',
      })
    },
  )

  it.each(wire.refusals)('fails when the model refuses %s', async (_how, end) => {
    expect(await test(() => Promise.resolve(new Response(wire.start + end)))).toEqual({
      ok: false,
      reason: 'The model refused to read this photo.',
    })
  })

  it('gives an error of the endpoint as that error', async () => {
    const body = '{"error":{"message":"No endpoints found that support image input"}}'
    expect(await test(() => Promise.resolve(new Response(body, { status: 404 })))).toEqual({
      ok: false,
      reason:
        'The endpoint answered with an error (404): No endpoints found that support image input.',
    })
  })

  it('fails with the error of the endpoint when it refuses the effort level', async () => {
    const body = '{"error":{"message":"Unsupported value: low"}}'
    const fetch = vi.fn<AskFetch>(() => Promise.resolve(new Response(body, { status: 400 })))
    expect(await test(fetch)).toEqual({
      ok: false,
      reason: 'The endpoint answered with an error (400): Unsupported value: low.',
    })
    expect(fetch.mock.calls[0]![1].body).toMatch(/effort":"low"/)
  })
})
