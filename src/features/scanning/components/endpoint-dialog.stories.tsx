import { expect, fn, within } from 'storybook/test'
import { emptyEndpoint } from '@/shared/receipt-reading/scanning-endpoint'
import preview from '../../../../.storybook/preview'
import { EndpointDialog } from './endpoint-dialog'

const ok = { ok: true } as const
const connected = {
  ...emptyEndpoint,
  baseUrl: 'https://openrouter.ai/api/v1',
  key: 'sk-made-up',
  connectionTest: ok,
}
const tests = {
  list: undefined,
  connectionRuns: false,
  imageRuns: false,
  save: fn(),
  runConnectionTest: fn(() => Promise.resolve(false)),
  runImageTest: fn(() => Promise.resolve()),
}

const meta = preview.meta({
  component: EndpointDialog,
  parameters: {
    layout: 'fullscreen',
    // Base UI puts them around an open popup. They hand the focus on, and never keep it.
    a11y: { context: { exclude: ['[data-base-ui-focus-guard]'] } },
  },
  args: { endpoint: emptyEndpoint, tests, onClose: fn() },
  // The dialog lies over the page, so the story needs the height of a screen.
  decorators: [(Story) => <div className="min-h-dvh">{Story()}</div>],
})

export const NothingSet = meta.story()

export const WrongKey = meta.story({
  args: {
    endpoint: {
      ...connected,
      connectionTest: { ok: false, reason: 'The endpoint did not accept the key (401).' },
    },
  },
})

export const ImageTestRuns = meta.story({
  args: {
    endpoint: { ...connected, model: 'maker/vision-small' },
    tests: { ...tests, list: { models: [{ id: 'maker/vision-small' }] }, imageRuns: true },
  },
})

export const TypedModelReadsNoImages = meta.story({
  args: {
    endpoint: {
      ...connected,
      model: 'text-only-large',
      imageTest: { ok: false, reason: 'This model does not read images.' },
    },
    tests: { ...tests, list: { models: [] } },
  },
})

export const Ready = meta.story({
  args: {
    endpoint: { ...connected, model: 'maker/vision-small', imageTest: ok },
    tests: { ...tests, list: { models: [{ id: 'maker/vision-small' }] } },
  },
})

export const AdvancedSet = meta.story({
  args: {
    endpoint: {
      ...connected,
      model: 'maker/vision-small',
      imageTest: ok,
      effort: 'xhigh',
      maxTokens: 8000,
      extraHeaders: { 'x-session': 'made-up', 'x-title': 'Money Tale' },
    },
    tests: {
      ...tests,
      list: { models: [{ id: 'maker/vision-small', efforts: ['low', 'high', 'xhigh'] }] },
    },
  },
})

export const AdvancedRefused = meta.story({
  args: AdvancedSet.input.args,
  play: async ({ canvasElement, userEvent }) => {
    const dialog = within(canvasElement.ownerDocument.body)
    await userEvent.type(dialog.getByLabelText('Cap on reply tokens'), '.5')
    await userEvent.type(dialog.getByLabelText('Extra headers'), '{Enter}user agent')
    await expect(dialog.getByText(/^Type a whole number/)).toBeVisible()
    await expect(dialog.getByText(/^Line 3 is not/)).toBeVisible()
  },
})
