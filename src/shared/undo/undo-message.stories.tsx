import { expect, fn } from 'storybook/test'
import preview from '../../../.storybook/preview'
import { UndoMessage } from './undo-message'
import { showMessage } from './undo-store'

const meta = preview.meta({
  component: UndoMessage,
  parameters: { layout: 'fullscreen' },
})

export const WithUndo = meta.story({
  beforeEach: () =>
    showMessage(
      'Wallet deleted.',
      fn(async () => {}),
    ),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Wallet deleted.')
    await userEvent.tab()
    await expect(canvas.getByRole('button', { name: 'Undo' })).toHaveFocus()
  },
})

export const WithAnAction = meta.story({
  beforeEach: () =>
    showMessage(
      '1 USD = 19.5 TMT (your rate: 19.2). Make it the current rate?',
      fn(async () => {}),
      'Make current',
    ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: /^Make current/ })).toBeVisible()
    await expect(canvas.queryByRole('button', { name: 'Undo' })).toBeNull()
  },
})

export const Refused = meta.story({
  beforeEach: () => showMessage('Not undone. Another wallet already has this name.'),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveTextContent('Not undone.')
    await expect(canvas.queryByRole('button', { name: 'Undo' })).toBeNull()
  },
})

export const LongText = meta.story({
  beforeEach: () =>
    showMessage(
      'Not undone. There is a rate for the same currency and date again, so nothing was put back.',
      fn(async () => {}),
    ),
})
