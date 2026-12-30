import type { ScanningEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import { defaultMaxTokens, type ApiStyle, type Message } from './api-style'
import { endpointError, messageIn, refused } from './endpoint-error'
import { listedModels } from './listed-models'

interface StreamEvent {
  choices?: {
    delta?: { content?: string | null; refusal?: string | null }
    finish_reason?: string | null
  }[]
  error?: unknown
}

/** OpenAI's own list says nothing about images or effort. The first two fields are OpenRouter's, the others Mistral's. */
interface ModelEntry {
  architecture?: { input_modalities?: unknown } | null
  reasoning?: { supported_efforts?: unknown } | null
  capabilities?: { vision?: unknown } | null
  reasoning_efforts?: unknown
}

function mayReadImages({ architecture, capabilities }: ModelEntry) {
  const inputs = architecture?.input_modalities
  return capabilities?.vision !== false && (!Array.isArray(inputs) || inputs.includes('image'))
}

function effortsIn({ reasoning, reasoning_efforts: mistrals }: ModelEntry) {
  const efforts = reasoning?.supported_efforts ?? mistrals
  return Array.isArray(efforts) ? efforts.filter((effort) => typeof effort === 'string') : undefined
}

const contentOf = ({ text, photos }: Message) =>
  photos
    ? [
        ...photos.map(({ mediaType, base64 }) => ({
          type: 'image_url',
          image_url: { url: `data:${mediaType};base64,${base64}` },
        })),
        { type: 'text', text },
      ]
    : text

/** OpenAI's own reasoning models refuse `max_tokens`, and many other endpoints know no other name. */
const capField = (baseUrl: string) =>
  baseUrl.startsWith('https://api.openai.com/') ? 'max_completion_tokens' : 'max_tokens'

/** Chat Completions, which most endpoints speak. */
export const openaiStyle: ApiStyle = {
  path: 'chat/completions',

  headers: (key) => ({ 'content-type': 'application/json', authorization: `Bearer ${key}` }),

  body: ({ baseUrl, model, effort, maxTokens }: ScanningEndpoint, messages) => ({
    model,
    // Without a stream, a reply that takes minutes is lost: the connection is dropped while nothing comes.
    stream: true,
    [capField(baseUrl)]: maxTokens ?? defaultMaxTokens,
    ...(effort && { reasoning_effort: effort }),
    messages: messages.map((message) => ({ role: message.role, content: contentOf(message) })),
  }),

  readEvent: (data, key) => {
    if (data === '[DONE]') {
      return {}
    }
    const event = JSON.parse(data) as StreamEvent
    if (event.error) {
      return { error: endpointError(messageIn(data), key) }
    }
    const choice = event.choices?.[0]
    if (choice?.delta?.refusal || choice?.finish_reason === 'content_filter') {
      return { error: refused }
    }
    return {
      text: choice?.delta?.content ?? undefined,
      cutOff: choice?.finish_reason === 'length',
    }
  },

  readModels: (reply) => ({
    models: listedModels<ModelEntry>(reply)
      .filter((model) => mayReadImages(model))
      .map((model) => ({ id: model.id, efforts: effortsIn(model) })),
  }),
}
