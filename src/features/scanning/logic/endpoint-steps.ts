import type { SavedEndpoint } from '@/shared/receipt-reading/scanning-endpoint'

export type StepStatus = 'done' | 'current' | 'failed' | 'locked'

export const isFilled = ({ baseUrl, key }: SavedEndpoint) => baseUrl !== '' && key !== ''

/** The four steps of the dialog, in their order. */
export function endpointSteps(endpoint: SavedEndpoint) {
  const { model, connectionTest, imageTest } = endpoint
  const filled = isFilled(endpoint)
  const tested = connectionTest?.ok === true
  const steps: Record<'endpoint' | 'connection' | 'model' | 'image', StepStatus> = {
    endpoint: filled && connectionTest?.ok !== false ? 'done' : 'current',
    connection: 'locked',
    model: 'locked',
    image: 'locked',
  }
  if (filled) {
    steps.connection = statusOf(connectionTest)
  }
  if (tested) {
    steps.model = model ? 'done' : 'current'
  }
  if (tested && model) {
    steps.image = statusOf(imageTest)
  }
  return steps
}

function statusOf(test: SavedEndpoint['connectionTest']): StepStatus {
  if (!test) {
    return 'current'
  }
  return test.ok ? 'done' : 'failed'
}
