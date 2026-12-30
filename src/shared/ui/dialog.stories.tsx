import { expect, fn, screen, waitFor } from 'storybook/test'
import preview from '../../../.storybook/preview'
import { Button } from './button'
import { Dialog } from './dialog'

const paragraphs = Array.from({ length: 30 }, (_, index) => (
  <p key={index}>Line {index + 1} of a body that is longer than the dialog.</p>
))

const meta = preview.meta({
  component: Dialog,
  parameters: {
    layout: 'fullscreen',
    // Base UI puts them around an open popup. They hand the focus on, and never keep it.
    a11y: { context: { exclude: ['[data-base-ui-focus-guard]'] } },
  },
  args: {
    title: 'Delete the old rates?',
    footer: (
      <>
        <Button>Cancel</Button>
        <Button primary>Delete</Button>
      </>
    ),
    children: paragraphs,
    onClose: fn(),
  },
  // The dialog lies over the page, so the story needs the height of a screen.
  decorators: [(Story) => <div className="min-h-96">{Story()}</div>],
})

const scrollsAboveTheFooter = async () => {
  const dialog = await screen.findByRole('dialog')
  const body = dialog.querySelector('[data-scroll-viewport]')!
  await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)
  await waitFor(() => expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus())
  await expect(screen.getByRole('button', { name: 'Delete' })).toBeVisible()
}

export const WithDescription = meta.story({
  args: { description: 'The rates you entered before this year. This cannot be undone.' },
  play: scrollsAboveTheFooter,
})

export const Wide = meta.story({ args: { wide: true }, play: scrollsAboveTheFooter })

export const WithoutDescription = meta.story({ play: scrollsAboveTheFooter })
