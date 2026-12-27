import preview from '../../../.storybook/preview'
import type { Command } from './commands'
import { PrefixStrip } from './prefix-strip'

const meta = preview.meta({
  component: PrefixStrip,
  decorators: [(Story) => <div className="w-46">{Story()}</div>],
})

const run = () => {}

const add: Command = { id: 'add', title: 'Add transactions', shortcut: 'prefix n', run }
const undo: Command = { id: 'undo', title: 'Undo', shortcut: 'prefix u', run }

/** The list of Transactions with something to undo. */
export const SeveralActions = meta.story({
  args: {
    commands: [
      add,
      { id: 'delete', title: 'Delete the chosen', shortcut: 'prefix x', panes: ['list'], run },
      { id: 'export', title: 'Export the matches', shortcut: 'prefix y', panes: ['list'], run },
      undo,
    ],
  },
})

/** A pane with no keys of its own, whose heading is left out. */
export const PageKeysOnly = meta.story({ args: { commands: [add, undo] } })

/** Items with nothing to undo: only the page letters and the pane numbers work. */
export const NoActions = meta.story({ args: { commands: [] } })
