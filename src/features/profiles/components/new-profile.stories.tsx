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

export const WithPassword = meta.story({
  args: { takenNames: ['Main'], onCancel: fn() },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Protect with a password' }))
    await expect(canvas.getByLabelText('Password again')).toBeVisible()
  },
})

export const NoPasswordTyped = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Protect with a password' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Create' }))
    await expect(await canvas.findByText('Type a password, or untick the box')).toBeVisible()
    await expect(args.onCreate).not.toHaveBeenCalled()
  },
})

export const PasswordsDiffer = meta.story({
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Protect with a password' }))
    await userEvent.type(canvas.getByLabelText('Password'), 'sesame')
    await userEvent.type(canvas.getByLabelText('Password again'), 'sesam{Enter}')
    await expect(await canvas.findByText('The passwords differ')).toBeVisible()
    await expect(args.onCreate).not.toHaveBeenCalled()
  },
})
