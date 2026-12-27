import { expect, fn } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { NewProfile } from './new-profile'

const meta = preview.meta({
  component: NewProfile,
  parameters: { layout: 'fullscreen' },
  args: { takenNames: [], onCreate: fn() },
})

export const FirstProfile = meta.story()

export const EmptyName = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.clear(canvas.getByRole('textbox', { name: 'Name' }))
    await userEvent.keyboard('{Enter}')
    await expect(await canvas.findByText('Give the profile a name')).toBeVisible()
    await expect(args.onCreate).not.toHaveBeenCalled()
  },
})

export const AnotherProfile = meta.story({ args: { takenNames: ['Main'], onCancel: fn() } })

export const TakenName = meta.story({
  args: { takenNames: ['Main'], onCancel: fn() },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Name' }), 'main {Enter}')
    await expect(await canvas.findByText('There is already a profile with this name')).toBeVisible()
    await expect(args.onCreate).not.toHaveBeenCalled()
  },
})
