import { expect, fn } from 'storybook/test'
import preview from '../../.storybook/preview'
import { withRouter } from '../../.storybook/with-router'
import { useCommandStore, useCommands, type Command } from '@/shared/commands/commands'
import { usePaneStore } from '@/shared/panes/pane-moves'
import { Sidebar } from './sidebar'

const run = () => {}
const commands: Command[] = [
  { id: 'add', title: 'Add transactions', shortcut: 'prefix n', run },
  { id: 'search', title: 'Search transactions', shortcut: 'prefix /', run },
  { id: 'delete', title: 'Transaction: delete', shortcut: 'prefix x', panes: ['list'], run },
  { id: 'undo', title: 'Undo', shortcut: 'prefix u', run },
]

function PageCommands() {
  useCommands(commands)
  return null
}

const meta = preview.meta({
  component: Sidebar,
  parameters: { layout: 'fullscreen' },
  args: { folded: false, onFold: fn() },
  decorators: [(Story) => <div className="flex h-160">{Story()}</div>, withRouter],
})

const arm = () => {
  useCommandStore.setState({ armed: true })
  usePaneStore.setState({ activeName: 'list' })
  return () => {
    useCommandStore.setState({ armed: false })
    usePaneStore.setState({ activeName: undefined })
  }
}

const withPageCommands = (Story: () => React.ReactNode) => (
  <>
    <PageCommands />
    {Story()}
  </>
)

export const Unfolded = meta.story()

export const UnfoldedArmed = meta.story({ beforeEach: arm, decorators: [withPageCommands] })

export const Folded = meta.story({
  args: { folded: true },
  play: async ({ canvas }) => {
    const nav = await canvas.findByRole('navigation', { name: 'Main' })
    await expect(nav.offsetWidth).toBe(52)
  },
})

/** The strip stands beside the bar, over the page, and is not cut off by it. */
export const FoldedArmed = meta.story({
  args: { folded: true },
  beforeEach: arm,
  decorators: [withPageCommands],
  play: async ({ canvas }) => {
    const nav = await canvas.findByRole('navigation', { name: 'Main' })
    const strip = canvas.getByRole('complementary', { name: 'Keys after the prefix' })
    const { left, top } = strip.getBoundingClientRect()
    await expect(left).toBeGreaterThan(nav.getBoundingClientRect().right)
    await expect(strip.contains(document.elementFromPoint(left + 20, top + 20))).toBe(true)
  },
})

/** A page with no keys of its own, whose strip is short. */
export const FoldedArmedNoActions = meta.story({ args: { folded: true }, beforeEach: arm })
