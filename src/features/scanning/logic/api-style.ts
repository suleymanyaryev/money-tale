import type { ScanningEndpoint } from '@/shared/receipt-reading/scanning-endpoint'

export interface Photo {
  mediaType: string
  base64: string
}

export interface Message {
  role: 'user' | 'assistant'
  text: string
  photos?: Photo[]
}

/** What one event of a streamed reply says. */
export interface ReplyPart {
  text?: string
  /** The reply ended at the cap on its tokens. */
  cutOff?: boolean
  /** Why there is no reply to read: the endpoint broke it off, or the model refused. */
  error?: string
}

export interface ListedModel {
  id: string
  /** The effort levels it takes. Missing when the list does not say. */
  efforts?: string[]
}

/** What a reply of `/models` lists. */
interface ModelPage {
  /** Without those it says read no images. None when the reply is no list. */
  models: ListedModel[]
  /** Where the list goes on, below the base URL. */
  nextPage?: string
}

/** How one API style asks and answers. */
export interface ApiStyle {
  /** Where a question goes, below the base URL. */
  path: string
  /** The style's own headers, with names in lower case. */
  headers: (key: string) => Record<string, string>
  body: (endpoint: ScanningEndpoint, messages: Message[]) => object
  /** The key is left out of an error. */
  readEvent: (data: string, key: string) => ReplyPart
  readModels: (reply: unknown) => ModelPage
}

export const defaultMaxTokens = 16_000
