import type { ScanningEndpoint } from '@/shared/receipt-reading/scanning-endpoint'

/** What the dialog says of each API style, in the order it offers them. */
export const styleTexts: Record<
  ScanningEndpoint['style'],
  { name: string; exampleUrl: string; added: string }
> = {
  anthropic: {
    name: 'Anthropic style',
    exampleUrl: 'https://api.anthropic.com/v1',
    added: '/models and /messages',
  },
  openai: {
    name: 'OpenAI style',
    exampleUrl: 'https://openrouter.ai/api/v1',
    added: '/models and /chat/completions',
  },
}
