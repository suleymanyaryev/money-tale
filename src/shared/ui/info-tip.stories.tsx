import { Lock } from 'lucide-react'
import { expect, screen, userEvent } from 'storybook/test'
import preview from '../../../.storybook/preview'
import { InfoTip } from './info-tip'

const meta = preview.meta({
  component: InfoTip,
  args: { text: 'Saved transactions keep their amounts in TMT.' },
})

export const Icon = meta.story({ args: { name: 'About rates' } })

const locked = (
  <>
    <Lock aria-hidden className="size-4" />
    Locked
  </>
)

export const Words = meta.story({ args: { children: locked } })

// The text is outside the story's own element, so the stories look for it on the whole screen.
async function open() {
  await userEvent.click(screen.getByRole('button', { name: 'Locked' }))
  await expect(
    await screen.findByText('Saved transactions keep their amounts in TMT.'),
  ).toBeVisible()
}

export const Open = meta.story({
  args: { children: locked },
  decorators: [(Story) => <div className="pb-20">{Story()}</div>],
  play: open,
})

/** The text stays on the screen when its button is at the right edge. */
export const OpenAtTheRight = meta.story({
  args: { children: locked, align: 'end' },
  decorators: [(Story) => <div className="flex w-80 justify-end pb-20">{Story()}</div>],
  play: open,
})
