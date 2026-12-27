import { expect, fn, screen, waitFor } from 'storybook/test'
import preview from '../../../../.storybook/preview'
import { DeleteProfileDialog } from './delete-profile-dialog'

const meta = preview.meta({
  component: DeleteProfileDialog,
  parameters: {
    layout: 'fullscreen',
    // Base UI puts them around an open popup. They hand the focus on, and never keep it.
    a11y: { context: { exclude: ['[data-base-ui-focus-guard]'] } },
  },
  args: { name: 'Testing', onDelete: fn(() => Promise.resolve(true)), onClose: fn() },
  // The dialog lies over the page, so the story needs the height of a screen.
  decorators: [(Story) => <div className="min-h-96">{Story()}</div>],
})

const field = () => screen.getByRole('textbox', { name: /to confirm/ })
const deleteButton = () => screen.getByRole('button', { name: 'Delete' })

export const Empty = meta.story({
  play: async () => {
    await waitFor(() => expect(field()).toHaveFocus())
    await expect(deleteButton()).toBeDisabled()
  },
})

export const PartTyped = meta.story({
  play: async ({ userEvent }) => {
    await userEvent.type(field(), 'Testi')
    await expect(deleteButton()).toBeDisabled()
  },
})

export const ExactName = meta.story({
  play: async ({ userEvent }) => {
    await userEvent.type(field(), 'Testing')
    await expect(deleteButton()).toBeEnabled()
  },
})

export const NotDeleted = meta.story({
  args: { onDelete: fn(() => Promise.resolve(false)) },
  play: async ({ userEvent }) => {
    await userEvent.type(field(), 'Testing{Enter}')
    await expect(await screen.findByRole('alert')).toHaveTextContent('was not fully deleted')
  },
})

export const LongName = meta.story({
  args: { name: 'Everything about the renovation of the flat on the second floor, 2026 and 2027' },
  globals: { viewport: { value: 'mobile1' } },
})
