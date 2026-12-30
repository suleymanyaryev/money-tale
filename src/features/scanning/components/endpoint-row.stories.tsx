import { fn } from 'storybook/test'
import { emptyEndpoint, type SavedEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import preview from '../../../../.storybook/preview'
import { EndpointRow } from './endpoint-row'

const ok = { ok: true } as const
const filled = { baseUrl: 'https://openrouter.ai/api/v1', key: 'sk-made-up' }
const states: Record<string, Partial<SavedEndpoint>> = {
  'not set up': {},
  'not tested': filled,
  'connection test failed': {
    ...filled,
    connectionTest: {
      ok: false,
      reason: 'The endpoint did not answer. Check the connection and the base URL.',
    },
  },
  'no model': { ...filled, connectionTest: ok },
  'image test failed': {
    ...filled,
    connectionTest: ok,
    model: 'text-only-large',
    imageTest: { ok: false, reason: 'This model does not read images.' },
  },
  ready: { ...filled, connectionTest: ok, model: 'maker/vision-small', imageTest: ok },
}

const meta = preview.meta({
  component: EndpointRow,
  parameters: { layout: 'padded' },
  args: { endpoint: emptyEndpoint, onOpen: fn() },
})

export const States = meta.story({
  render: ({ onOpen }) => (
    <div className="grid max-w-2xl gap-2">
      {Object.entries(states).map(([name, fields]) => (
        <EndpointRow key={name} endpoint={{ ...emptyEndpoint, ...fields }} onOpen={onOpen} />
      ))}
    </div>
  ),
})
