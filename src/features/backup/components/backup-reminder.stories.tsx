import { expect, fn } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { BackupReminder } from './backup-reminder'

const meta = preview.meta({
  component: BackupReminder,
  args: { days: 8, onBackUp: fn() },
  parameters: { layout: 'fullscreen' },
})

export const Old = meta.story()

export const NeverBackedUp = meta.story({ args: { days: null } })

export const InANarrowColumn = meta.story({
  args: { days: 128 },
  decorators: [(Story) => <div className="w-46">{Story()}</div>],
})

export const OnAPhone = meta.story({
  globals: { viewport: { value: 'mobile1' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Back up now' })).toBeVisible()
  },
})
