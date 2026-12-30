import type { ScanningEndpoint } from '@/shared/receipt-reading/scanning-endpoint'

const eventOf = (event: object) => `data: ${JSON.stringify(event)}\n\n`
const namedEvent = (event: { type: string; [field: string]: unknown }) =>
  `event: ${event.type}\n${eventOf(event)}`

/** What an endpoint of one API style is sent and sends back. */
interface Wire {
  style: ScanningEndpoint['style']
  questionUrl: string
  keyHeaders: Record<string, string>
  /** The start of an image in the body of a question. */
  imageStart: (mediaType: string) => string
  /** The content of a message with only a text. */
  textContent: (text: string) => unknown
  start: string
  text: (text: string) => string
  end: (cutOff: boolean) => string
  error: (message: string) => string
  /** The end of a reply that the model refuses, in each way that the style has. */
  refusals: [how: string, events: string][]
}

const openai: Wire = {
  style: 'openai',
  questionUrl: 'https://ai.example/v1/chat/completions',
  keyHeaders: { authorization: 'Bearer sk-1' },
  imageStart: (mediaType) => `data:${mediaType};base64,`,
  textContent: (text) => text,
  start: '',
  text: (content) => eventOf({ choices: [{ delta: { content } }] }),
  end: (cutOff) =>
    `${eventOf({ choices: [{ delta: {}, finish_reason: cutOff ? 'length' : 'stop' }] })}data: [DONE]\n\n`,
  error: (message) => eventOf({ error: { message } }),
  refusals: [
    [
      'with a refusal',
      [
        eventOf({ choices: [{ delta: { refusal: "I'm sorry, " }, finish_reason: null }] }),
        eventOf({ choices: [{ delta: { refusal: 'I cannot.' }, finish_reason: null }] }),
        eventOf({ choices: [{ delta: {}, finish_reason: 'stop' }] }),
        'data: [DONE]\n\n',
      ].join(''),
    ],
    [
      'by its content filter',
      `${eventOf({ choices: [{ delta: {}, finish_reason: 'content_filter' }] })}data: [DONE]\n\n`,
    ],
  ],
}

const anthropic: Wire = {
  style: 'anthropic',
  questionUrl: 'https://ai.example/v1/messages',
  keyHeaders: {
    'x-api-key': 'sk-1',
    'anthropic-version': '2023-06-01',
    'anthropic-dangerous-direct-browser-access': 'true',
  },
  imageStart: (mediaType) => `"media_type":"${mediaType}","data":"`,
  textContent: (text) => [{ type: 'text', text }],
  start: [
    namedEvent({ type: 'message_start', message: { content: [], stop_reason: null } }),
    namedEvent({
      type: 'content_block_start',
      index: 0,
      content_block: { type: 'thinking', thinking: '', signature: '' },
    }),
    namedEvent({ type: 'ping' }),
    namedEvent({
      type: 'content_block_delta',
      index: 0,
      delta: { type: 'thinking_delta', thinking: 'A receipt.' },
    }),
    namedEvent({ type: 'content_block_stop', index: 0 }),
    namedEvent({
      type: 'content_block_start',
      index: 1,
      content_block: { type: 'text', text: '' },
    }),
  ].join(''),
  text: (text) =>
    namedEvent({ type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text } }),
  end: (cutOff) =>
    [
      namedEvent({ type: 'content_block_stop', index: 1 }),
      namedEvent({
        type: 'message_delta',
        delta: { stop_reason: cutOff ? 'max_tokens' : 'end_turn', stop_sequence: null },
        usage: { output_tokens: 12 },
      }),
      namedEvent({ type: 'message_stop' }),
    ].join(''),
  error: (message) => namedEvent({ type: 'error', error: { type: 'overloaded_error', message } }),
  refusals: [
    [
      'with the stop reason',
      [
        namedEvent({ type: 'content_block_stop', index: 1 }),
        namedEvent({
          type: 'message_delta',
          delta: {
            stop_reason: 'refusal',
            stop_sequence: null,
            stop_details: { type: 'refusal', category: null, explanation: null },
          },
          usage: { output_tokens: 1 },
        }),
        namedEvent({ type: 'message_stop' }),
      ].join(''),
    ],
  ],
}

/** For the tests that every API style has to pass. */
export const wires = [openai, anthropic]
