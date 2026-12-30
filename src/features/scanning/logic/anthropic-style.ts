import type { ScanningEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import { defaultMaxTokens, type ApiStyle, type Message } from './api-style'
import { endpointError, messageIn, refused } from './endpoint-error'
import { listedModels } from './listed-models'

interface StreamEvent {
  type?: string
  /** Of a piece of the text, or of the message as a whole, which has the stop reason. */
  delta?: { text?: string; stop_reason?: string | null }
}

type Capability = { supported?: unknown } | null

interface ModelEntry {
  capabilities?: {
    image_input?: Capability
    /** Beside its own `supported` it holds each level by its name. */
    effort?: Record<string, unknown> | null
  } | null
}

function effortsIn({ capabilities }: ModelEntry) {
  const { supported, ...levels } = capabilities?.effort ?? {}
  if (supported === false) {
    return []
  }
  const efforts = Object.keys(levels).filter(
    (level) => (levels[level] as Capability)?.supported === true,
  )
  return efforts.length > 0 ? efforts : undefined
}

const contentOf = ({ text, photos = [] }: Message) => [
  ...photos.map(({ mediaType, base64 }) => ({
    type: 'image',
    source: { type: 'base64', media_type: mediaType, data: base64 },
  })),
  { type: 'text', text },
]

/** The Messages API of Anthropic. */
export const anthropicStyle: ApiStyle = {
  path: 'messages',

  headers: (key) => ({
    'content-type': 'application/json',
    'x-api-key': key,
    'anthropic-version': '2023-06-01',
    // Without it Anthropic refuses a request from a browser, and the page cannot read why.
    'anthropic-dangerous-direct-browser-access': 'true',
  }),

  body: ({ model, effort, maxTokens }: ScanningEndpoint, messages) => ({
    model,
    stream: true,
    max_tokens: maxTokens ?? defaultMaxTokens,
    ...(effort && { output_config: { effort } }),
    messages: messages.map((message) => ({ role: message.role, content: contentOf(message) })),
  }),

  readEvent: (data, key) => {
    const { type, delta } = JSON.parse(data) as StreamEvent
    if (type === 'error') {
      return { error: endpointError(messageIn(data), key) }
    }
    return delta?.stop_reason === 'refusal'
      ? { error: refused }
      : { text: delta?.text, cutOff: delta?.stop_reason === 'max_tokens' }
  },

  readModels: (reply) => {
    const { has_more: hasMore, last_id: lastId } = (reply ?? {}) as {
      has_more?: unknown
      last_id?: unknown
    }
    return {
      models: listedModels<ModelEntry>(reply)
        .filter(({ capabilities }) => capabilities?.image_input?.supported !== false)
        .map((model) => ({ id: model.id, efforts: effortsIn(model) })),
      nextPage:
        hasMore === true && typeof lastId === 'string'
          ? `models?after_id=${encodeURIComponent(lastId)}`
          : undefined,
    }
  },
}
