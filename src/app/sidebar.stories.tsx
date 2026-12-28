import { expect, fn } from 'storybook/test'
import preview from '../../.storybook/preview'
import { withRouter } from '../../.storybook/with-router'
import { useCommandStore } from '@/shared/commands/commands'
import { Sidebar } from './sidebar'

const meta = preview.meta({
  component: Sidebar,
  parameters: { layout: 'fullscreen' },
  args: { folded: false, onFold: fn(), profileName: 'Real', onExit: fn() },
  decorators: [(Story) => <div className="flex h-160">{Story()}</div>, withRouter],
})

const arm = () => {
  useCommandStore.setState({ armed: true })
  return () => useCommandStore.setState({ armed: false })
}

export const Unfolded = meta.story()

const longName = 'Everything about the renovation of the flat on the second floor'

/** The name is cut off, and neither widens the bar nor the row. */
export const UnfoldedLongName = meta.story({
  args: { profileName: longName },
  play: async ({ canvas }) => {
    const nav = await canvas.findByRole('navigation', { name: 'Main' })
    const exit = canvas.getByRole('button', { name: `Exit ${longName}` })
    await expect(exit.getBoundingClientRect().right).toBeLessThan(nav.getBoundingClientRect().right)
  },
})

export const UnfoldedArmed = meta.story({ beforeEach: arm })

export const Folded = meta.story({
  args: { folded: true },
  play: async ({ canvas }) => {
    const nav = await canvas.findByRole('navigation', { name: 'Main' })
    await expect(nav.offsetWidth).toBe(52)
  },
})

export const FoldedLongName = meta.story({
  args: { folded: true, profileName: longName },
  play: async ({ canvas }) => {
    const nav = await canvas.findByRole('navigation', { name: 'Main' })
    await expect(nav.offsetWidth).toBe(52)
    await expect(canvas.getByRole('button', { name: `Exit ${longName}` })).toHaveAttribute(
      'title',
      `Exit ${longName}`,
    )
  },
})

export const FoldedArmed = meta.story({ args: { folded: true }, beforeEach: arm })
