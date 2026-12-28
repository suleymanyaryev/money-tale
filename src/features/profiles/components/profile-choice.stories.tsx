import { expect, fn, screen, type userEvent as UserEvent, within } from 'storybook/test'
import { useCommandStore } from '@/shared/commands/commands'
import preview from '../../../../.storybook/preview'
import { ProfileChoice } from './profile-choice'

const main = { id: 'main', name: 'Main', file: 'money-tale.db' }
const real = {
  id: 'real',
  name: 'Real',
  file: 'real.db',
  password: { version: 1 as const, salt: '00', check: '00' },
}
const testing = { id: 'testing', name: 'Testing', file: 'testing.db' }

const meta = preview.meta({
  component: ProfileChoice,
  parameters: { layout: 'fullscreen' },
  args: {
    profiles: [main],
    onOpen: fn(),
    onPassword: fn(() => Promise.resolve(false)),
    onRename: fn(),
    onNew: fn(),
    onDelete: fn(() => Promise.resolve(true)),
  },
})

const several = [main, real, testing]

type Play = { canvasElement: HTMLElement; userEvent: ReturnType<typeof UserEvent.setup> }

// The menu is drawn outside the story.
async function openMenu({ canvasElement, userEvent }: Play) {
  const row = within(canvasElement)
  await userEvent.click(row.getByRole('button', { name: 'Actions for Testing' }))
  return screen.findByRole('menuitem', { name: 'Rename' })
}

export const OneProfile = meta.story()

export const Several = meta.story({ args: { profiles: several, lastOpened: 'real' } })

/** Its keys, those of a profile on the one that has the focus. */
export const Armed = meta.story({
  args: { profiles: several, lastOpened: 'real' },
  beforeEach: () => {
    useCommandStore.setState({ armed: true })
    return () => useCommandStore.setState({ armed: false })
  },
})

export const PasswordAsked = meta.story({
  args: { profiles: several, lastOpened: 'real' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^Real/ }))
    await expect(canvas.getByLabelText('Password')).toHaveFocus()
  },
})

export const WrongPassword = meta.story({
  args: { profiles: several, lastOpened: 'real' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^Real/ }))
    await userEvent.type(canvas.getByLabelText('Password'), 'sesame{Enter}')
    await expect(await canvas.findByText('Wrong password. Nothing was opened.')).toBeVisible()
  },
})

export const RowMenu = meta.story({
  args: { profiles: several },
  play: async (context) => {
    await expect(await openMenu(context)).toBeVisible()
  },
})

export const Renaming = meta.story({
  args: { profiles: several },
  play: async (context) => {
    await context.userEvent.click(await openMenu(context))
    await expect(await context.canvas.findByRole('textbox', { name: 'Name' })).toHaveFocus()
  },
})

export const RenameRefused = meta.story({
  args: { profiles: several },
  play: async (context) => {
    const { canvas, userEvent, args } = context
    await userEvent.click(await openMenu(context))
    await expect(await canvas.findByRole('textbox', { name: 'Name' })).toHaveFocus()
    // Over the selected name.
    await userEvent.keyboard('main{Enter}')
    await expect(await canvas.findByText('There is already a profile with this name')).toBeVisible()
    await expect(args.onRename).not.toHaveBeenCalled()
  },
})

export const LongName = meta.story({
  args: {
    profiles: [
      main,
      {
        id: 'long',
        name: 'Everything about the renovation of the flat on the second floor, 2026 and 2027',
        file: 'long.db',
      },
    ],
  },
  globals: { viewport: { value: 'mobile1' } },
})
