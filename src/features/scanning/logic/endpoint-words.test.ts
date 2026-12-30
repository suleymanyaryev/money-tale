import { expect, it } from 'vitest'
import { emptyEndpoint, type SavedEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import { endpointWords } from './endpoint-words'

const ok = { ok: true } as const
const filled = { baseUrl: 'https://ai.example:8443/api/v1', key: 'sk-1' }

it.each<[Partial<SavedEndpoint>, string, string]>([
  [{}, 'Not set up', ''],
  [{ key: 'sk-1' }, 'Set up but not tested', ''],
  [filled, 'Set up but not tested', 'ai.example:8443'],
  [
    { ...filled, connectionTest: { ok: false, reason: 'No answer.' }, model: 'reader-2' },
    'Connection test failed',
    'No answer.',
  ],
  [{ ...filled, connectionTest: ok }, 'No model chosen', 'ai.example:8443'],
  [
    { ...filled, connectionTest: ok, model: 'reader-2' },
    'Set up but not tested',
    'ai.example:8443 · reader-2',
  ],
  [
    { ...filled, connectionTest: ok, model: 'x', imageTest: { ok: false, reason: 'Blind.' } },
    'Image test failed',
    'Blind.',
  ],
  [
    { ...filled, connectionTest: ok, model: 'reader-2', imageTest: ok },
    'Ready to scan',
    'ai.example:8443 · reader-2',
  ],
])('says where %o stands: %s', (fields, state, detail) => {
  expect(endpointWords({ ...emptyEndpoint, ...fields })).toMatchObject({ state, detail })
})
