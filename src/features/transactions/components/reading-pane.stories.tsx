import { expect } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { ReadingPane } from './reading-pane'

const now = new Date(2026, 11, 20, 18, 4)

const meta = preview.meta({
  component: ReadingPane,
  args: { id: 'one', adding: true, startedAt: now.getTime() - 48_000 },
  beforeEach: () => {
    const real = Date.now
    Date.now = () => now.getTime()
    return () => {
      Date.now = real
    }
  },
  decorators: [(Story) => <div className="h-[600px] w-[1064px] max-w-full">{Story()}</div>],
  parameters: { layout: 'fullscreen' },
})

export const Running = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.getByText('0:48')).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Stop' })).toBeVisible()
  },
})
