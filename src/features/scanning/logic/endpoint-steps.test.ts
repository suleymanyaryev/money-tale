import { expect, it } from 'vitest'
import { emptyEndpoint, type SavedEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import { endpointSteps } from './endpoint-steps'

const ok = { ok: true } as const
const failed = { ok: false, reason: 'No.' } as const
const filled = { baseUrl: 'https://ai.example/v1', key: 'sk-1' }

it.each<[string, Partial<SavedEndpoint>, string[]]>([
  ['nothing set', {}, ['current', 'locked', 'locked', 'locked']],
  ['no key yet', { baseUrl: filled.baseUrl }, ['current', 'locked', 'locked', 'locked']],
  ['not tested', filled, ['done', 'current', 'locked', 'locked']],
  [
    'a failed connection, with the model it had',
    { ...filled, model: 'reader-2', connectionTest: failed, imageTest: ok },
    ['current', 'failed', 'locked', 'locked'],
  ],
  ['connected', { ...filled, connectionTest: ok }, ['done', 'done', 'current', 'locked']],
  [
    'a model that is not tested',
    { ...filled, connectionTest: ok, model: 'reader-2' },
    ['done', 'done', 'done', 'current'],
  ],
  [
    'a model that reads no images',
    { ...filled, connectionTest: ok, model: 'reader-2', imageTest: failed },
    ['done', 'done', 'done', 'failed'],
  ],
  [
    'ready',
    { ...filled, connectionTest: ok, model: 'reader-2', imageTest: ok },
    ['done', 'done', 'done', 'done'],
  ],
])('gives the steps of an endpoint: %s', (_what, fields, steps) => {
  expect(Object.values(endpointSteps({ ...emptyEndpoint, ...fields }))).toEqual(steps)
})
